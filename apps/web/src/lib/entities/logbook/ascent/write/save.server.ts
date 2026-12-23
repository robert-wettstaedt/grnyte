import { fieldEdit } from '$lib/components/forms/seed/was'
import { blank, formError, type FormMessage } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { createUpdateEvent, insertEvent, lastChanges } from '$lib/entities/feed/event/emit/event.server'
import { notify, notifyMentions } from '$lib/entities/feed/notification/write/notification.server'
import { recalcUserGradeAndRating } from '$lib/entities/guidebook/route/attributes/user-grade.server'
import { ascents, routes } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { byIdOrUuid, requireRowForm } from '$lib/infra/remote/access/require.server'
import { canEditAscent, canLogAscent } from '@grnyte/shared/entities/logbook/ascent/permissions'
import type { updateAscentSchema } from '@grnyte/shared/entities/logbook/ascent/schema'
import type { Conflict } from '@grnyte/shared/queue/queue'
import { invalid } from '@sveltejs/kit'
import { and, eq, isNull } from 'drizzle-orm'
import type { AscentFormValue } from '../model/dto'
import { recordAccolades } from '../summary/accolade.server'

export type Refuse = (
  message: FormMessage,
  field?: 'dateTime' | 'gradeFk' | 'humidity' | 'notes' | 'rating' | 'temperature' | 'type',
  conflicts?: Conflict[],
) => never

type SaveContext = Pick<Context, 'afterCommit' | 'db' | 'user' | 'userRegions'>

/** Log an ascent of a route. Answers `{ id }` instead of redirecting so the form can
 *  finalize its background media uploads against the new ascent before navigating. */
export async function createAscentRow(value: AscentFormValue, { afterCommit, db, user, userRegions }: SaveContext) {
  // Before the gates: a create resent from a device queue answers its ascent even if the route went since.
  const made = value.uuid == null ? undefined : await madeBefore(db, value.uuid, user.id)
  if (made != null) return made

  const route = await db.query.routes.findFirst({
    where: and(byIdOrUuid(routes, value.routeId), isNull(routes.deletedAt)),
  })

  if (route == null) {
    invalid(formError('routes_notFound'))
  }

  if (!canLogAscent(userRegions, route)) {
    invalid(formError('form_noPermission'))
  }

  const [ascent] = await db
    .insert(ascents)
    .values({
      createdBy: user.id,
      dateTime: value.dateTime,
      gradeFk: value.gradeFk,
      humidity: value.humidity,
      notes: blank(value.notes),
      rating: value.rating,
      regionFk: route.regionFk,
      routeFk: route.id,
      temperature: value.temperature,
      type: value.type,
      uuid: value.uuid,
    })
    .onConflictDoNothing({ target: ascents.uuid })
    .returning()

  // A copy of the same create committed in between.
  if (ascent == null) return (await madeBefore(db, value.uuid!, user.id)) ?? invalid(formError('error_server_title'))

  await recalcUserGradeAndRating(db, route.id)

  // Before the event, so the card the event produces can read the claim off the ascent it points
  // at rather than waiting a sync tick for it.
  await recordAccolades(db, { createdBy: user.id, routeFk: route.id }, user.id)

  await insertEvent(db, {
    actorFk: user.id,
    object: { id: ascent.id, type: 'ascent' },
    regionFk: route.regionFk,
    verb: 'create',
  })

  afterCommit(() =>
    notifyMentions({
      actorFk: user.id,
      body: value.notes,
      object: { id: ascent.id, type: 'ascent' },
      regionFk: route.regionFk,
    }),
  )

  // The form needs the id to finalize its uploads against the new ascent.
  return { data: { id: ascent.id } }
}

/** Edit an ascent: writes only the fields `was` names, refusing one someone else changed meanwhile (design D10). */
// fallow-ignore-next-line complexity -- the per-field `was` compare (design D1), one branch per field inside one transaction
export async function updateAscentRow(
  { id, was, ...value }: z.output<typeof updateAscentSchema>,
  { afterCommit, db, user, userRegions }: SaveContext,
  refuse: Refuse,
) {
  const ascent = await requireRowForm(
    () =>
      id == null
        ? Promise.resolve(undefined)
        : db.query.ascents.findFirst({ where: and(byIdOrUuid(ascents, id), isNull(ascents.deletedAt)) }),
    // fallow-ignore-next-line code-duplication -- the delete's gate, through requireRowForm for a form's message
    (row) => canEditAscent(userRegions, user.id, row),
    formError('ascents_notFound'),
  )

  const stored = {
    dateTime: ascent.dateTime,
    gradeFk: ascent.gradeFk,
    humidity: ascent.humidity,
    notes: ascent.notes ?? '',
    rating: ascent.rating,
    temperature: ascent.temperature,
    type: ascent.type,
  }
  const next = {
    dateTime: value.dateTime,
    gradeFk: value.gradeFk ?? null,
    humidity: value.humidity ?? null,
    notes: value.notes,
    rating: value.rating ?? null,
    temperature: value.temperature ?? null,
    type: value.type,
  }
  // fallow-ignore-next-line code-duplication -- each entity's changed-fields save reads alike (design D1)
  const { conflicting, newEntity, oldEntity, writes, wrote } = fieldEdit(stored, next, was)
  if (conflicting.length > 0) {
    refuse(
      formError('queued_fieldChanged'),
      conflicting[0],
      await lastChanges(db, { id: ascent.id, type: 'ascent' }, conflicting),
    )
  }
  if (writes.length === 0) return { data: { id: ascent.id, routeFk: ascent.routeFk } }

  const columns = { ...next, notes: blank(value.notes) }
  await db
    .update(ascents)
    .set(Object.fromEntries(writes.map((key) => [key, columns[key]])))
    .where(eq(ascents.id, ascent.id))

  await recalcUserGradeAndRating(db, ascent.routeFk)

  // A correction can move the two things a claim reads: the grade, and whether the row is an
  // attempt or a send. Both can make a banner true that was not, or false that was.
  await recordAccolades(db, ascent, user.id)

  const edited = await createUpdateEvent(db, {
    actorFk: user.id,
    newEntity,
    object: { id: ascent.id, type: 'ascent' },
    oldEntity,
    regionFk: ascent.regionFk,
  })

  // A region admin may edit anybody's log, and the climber has no other way of finding out.
  // `notify` drops the actor from the recipients, so editing your own is silent.
  //
  // Gated on the diff, not on the submit: a region admin who opens somebody's ascent and saves it
  // untouched logs no event, and must not announce one either. Worse than the noise, the
  // unique index would keep that empty save as the row for this (actor, ascent, kind) pair and
  // swallow the real edit that followed it.
  if (edited) {
    afterCommit(() =>
      notify({
        actorFk: user.id,
        object: { id: ascent.id, type: 'ascent' },
        regionFk: ascent.regionFk,
        sourceType: 'ascent_edited',
        userFks: [ascent.createdBy],
      }),
    )
  }

  if (wrote('notes')) {
    afterCommit(() =>
      notifyMentions({
        actorFk: user.id,
        body: value.notes,
        object: { id: ascent.id, type: 'ascent' },
        previousBody: ascent.notes,
        regionFk: ascent.regionFk,
      }),
    )
  }

  return { data: { id: ascent.id, routeFk: ascent.routeFk } }
}

/** The caller's ascent made under `uuid`; another member's id is refused without naming it. */
async function madeBefore(db: SaveContext['db'], uuid: string, userId: number) {
  const [made] = await db
    .select({ createdBy: ascents.createdBy, id: ascents.id })
    .from(ascents)
    .where(eq(ascents.uuid, uuid))
  if (made == null) return undefined
  if (made.createdBy !== userId) invalid(formError('error_server_title'))
  return { data: { id: made.id } }
}
