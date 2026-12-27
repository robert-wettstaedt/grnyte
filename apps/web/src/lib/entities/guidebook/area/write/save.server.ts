import { fieldEdit } from '$lib/components/forms/seed/was'
import { blank, formError, type FormMessage } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { createUpdateEvent, insertEvent, lastChanges } from '$lib/entities/feed/event/emit/event.server'
import { notifyMentions } from '$lib/entities/feed/notification/write/notification.server'
import { areas } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { insertOnce, madeBefore } from '$lib/infra/remote/access/require.server'
import { canAddArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import type { updateAreaSchema } from '@grnyte/shared/entities/guidebook/area/schema'
import type { Conflict } from '@grnyte/shared/queue/queue'
import { and, eq, isNull, not } from 'drizzle-orm'
import { goneParent, loadParentArea, requireEditableArea } from '../lifecycle/guards.server'
import { refreshAreaType } from '../model/area.server'
import type { createAreaSchema } from '../model/dto'

export type Refuse = (
  message: FormMessage,
  field?: 'description' | 'name' | 'parentFk',
  conflicts?: Conflict[],
) => never

type Value = z.output<typeof createAreaSchema>
type Writer = Pick<Context, 'afterCommit' | 'db' | 'user' | 'userRegions'>

/** Areas sharing a parent; top-level ones share their region. Name clashes are checked over these. */
const siblingsOf = (regionFk: number, parentFk: null | number | undefined) =>
  parentFk == null ? and(eq(areas.regionFk, regionFk), isNull(areas.parentFk)) : eq(areas.parentFk, parentFk)

export async function createAreaRow(value: Value, { afterCommit, db, user, userRegions }: Writer, refuse: Refuse) {
  // Before the gates, as `createAscentRow`: a resent create answers its row.
  const made = await madeBefore(db, areas, value.uuid, user.id, formError('areas_notFound'))
  if (made != null) return made

  const { parent: parentArea, status } = await loadParentArea(db, value.parentFk, value.regionFk)

  if (status === 'missing') {
    refuse(await goneParent(db, areas, value.parentFk!, formError('areas_parentNotFound')), 'parentFk')
  }

  if (!canAddArea(userRegions, { ...value, type: null })) {
    refuse(formError('form_noPermission'))
  }
  // An editor of its region: the parent became a sector meanwhile.
  if (parentArea != null && !canAddArea(userRegions, parentArea)) {
    refuse(formError('areas_parentHoldsBlocks', { name: parentArea.name }), 'parentFk')
  }

  // A child must live in its parent's region; otherwise it could be created in region A
  // under a parent in region B, where B can neither see nor moderate it.
  if (status === 'wrongRegion') {
    refuse(formError('form_noPermission'))
  }

  // Live siblings only: a cleared one is absent from the tree, the map and search, so refusing
  // against it names a blocker the reader cannot find or clear. Restoring it later can leave two
  // siblings sharing a name, which is the accepted cost of the reader-facing reading.
  const existingAreasResult = await db.query.areas.findMany({
    where: and(isNull(areas.deletedAt), eq(areas.name, value.name), siblingsOf(value.regionFk, parentArea?.id)),
  })

  if (existingAreasResult.length > 0) {
    refuse(formError('areas_nameExists', { name: existingAreasResult[0].name }), 'name')
  }

  // `regionFk` and `parentFk` are client-supplied here on purpose: on a create there is no stored
  // row to disagree with, `canAddArea` gates on exactly these values, and `loadParentArea` has
  // already refused a cross-region parent.
  const created = await insertOnce(
    db,
    areas,
    {
      createdBy: user.id,
      // Empty stores as NULL, never '': "not set" gets one representation, so a later
      // `description IS NULL` means what it says. Same as `routes` and `blocks`. Trimmed,
      // because the editor reserialises an emptied document with a trailing newline.
      description: blank(value.description),
      name: value.name,
      parentFk: parentArea?.id,
      regionFk: value.regionFk,
      // Derived, never submitted: `refreshAreaType` owns this column (a block makes a sector, a
      // sub-area makes an area). A new area holds neither, so it starts untyped.
      type: null,
      uuid: value.uuid,
    },
    formError('areas_notFound'),
    refuse,
  )
  if ('data' in created) return created
  const createdArea = created.row

  if (parentArea != null) {
    await refreshAreaType(db, parentArea.id)
  }

  // No name and no parent stored: an area soft-deletes, so `areas.name` and `areas.parent_fk`
  // are still readable through the object key when the card renders.
  await insertEvent(db, {
    actorFk: user.id,
    object: { id: createdArea.id, type: 'area' },
    regionFk: createdArea.regionFk,
    verb: 'create',
  })

  afterCommit(() =>
    notifyMentions({
      actorFk: user.id,
      body: value.description,
      object: { id: createdArea.id, type: 'area' },
      regionFk: createdArea.regionFk,
    }),
  )

  return { data: { id: createdArea.id } }
}

export async function updateAreaRow(
  { id, was, ...value }: z.output<typeof updateAreaSchema>,
  { afterCommit, db, user, userRegions }: Writer,
  refuse: Refuse,
) {
  const area = await requireEditableArea(db, userRegions, id)
  const stored = { description: area.description, name: area.name }
  const next = { description: value.description, name: value.name }

  const { conflicting, newEntity, oldEntity, writes, wrote } = fieldEdit(stored, next, was)
  if (conflicting.length > 0) {
    refuse(
      formError('queued_fieldChanged'),
      conflicting[0],
      await lastChanges(db, { id: area.id, type: 'area' }, conflicting),
    )
  }
  if (writes.length === 0) return

  if (wrote('name')) {
    const existingAreasResult = await db.query.areas.findMany({
      where: and(
        isNull(areas.deletedAt),
        eq(areas.name, value.name),
        siblingsOf(area.regionFk, area.parentFk),
        not(eq(areas.id, area.id)),
      ),
    })

    if (existingAreasResult.length > 0) {
      refuse(formError('areas_nameExists', { name: existingAreasResult[0].name }), 'name')
    }
  }

  // Explicit columns, not a spread: `areaActionSchema` is shared with `createArea` and also carries
  // `regionFk` and `parentFk`. See `no-drizzle-mass-assignment` in eslint.config.js.
  await db
    .update(areas)
    .set({
      ...(wrote('description') ? { description: blank(value.description) } : {}),
      ...(wrote('name') ? { name: value.name } : {}),
    })
    .where(eq(areas.id, area.id))

  await createUpdateEvent(db, {
    actorFk: user.id,
    newEntity,
    object: { id: area.id, type: 'area' },
    oldEntity,
    regionFk: area.regionFk,
  })

  if (wrote('description')) {
    afterCommit(() =>
      notifyMentions({
        actorFk: user.id,
        body: value.description,
        object: { id: area.id, type: 'area' },
        previousBody: area.description,
        regionFk: area.regionFk,
      }),
    )
  }
}
