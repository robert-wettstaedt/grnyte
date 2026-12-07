import { blocks, grades, routes, routesToFirstAscensionists, routesToTags, type Route } from '$lib/db/schema'
import { blank, formError, type FormMessage } from '$lib/forms/schemas'
import { fieldsToWrite } from '$lib/forms/was'
import type * as z from '$lib/forms/zod'
import type { Context } from '$lib/remote/authed.server'
import { requireRowForm } from '$lib/remote/require.server'
import { and, eq, inArray, isNull } from 'drizzle-orm'
import { areaAncestry } from '../area/area.server'
import { areaIdsOf } from '../area/areaIds'
import { createUpdateEvent, insertEvent } from '../event/event.server'
import { notifyMentions } from '../notification/notification.server'
import { regionTags } from '../region/tagVocabulary'
import { climberKey, type RouteFormValue, type updateRouteSchema } from './dto'
import { routeListsFingerprint } from './fingerprint'
import { resolveFirstAscensionists } from './firstAscensionist.server'
import { canAddRoute, canEditRoute } from './permissions'
import { recalcUserGradeAndRating } from './user-grade.server'

export type Refuse = (
  message: FormMessage,
  field?: 'description' | 'firstAscentYear' | 'gradeFk' | 'name' | 'rating',
) => never

/**
 * Drop tags a submission may not write. `routes_to_tags.tag_fk` has no foreign key any more (a
 * region owns its own vocabulary, see `regions.settings.tags`) and `routeActionSchema.tags` is free
 * text, so this is the only thing standing between a forged submission and an unknown string on a
 * route. Callers decide what `allowed` is, because the edit path also has to let through whatever
 * the route already carries.
 */
export const allowedTags = (allowed: string[], submitted: string[]) => submitted.filter((tag) => allowed.includes(tag))

/** Create a route under a block. Answers `{ id }`: the form needs it to finalize its uploads. */
export async function createRouteRow(
  value: RouteFormValue,
  { afterCommit, db, user, userRegions }: Pick<Context, 'afterCommit' | 'db' | 'user' | 'userRegions'>,
  refuse: Refuse,
) {
  const block = await db.query.blocks.findFirst({
    where: and(eq(blocks.id, value.blockId), isNull(blocks.deletedAt)),
  })

  if (block == null) {
    refuse(formError('blocks_notFound'))
  }

  if (!canAddRoute(userRegions, block)) {
    refuse(formError('form_noPermission'))
  }

  const duplicate = await findDuplicateName(db, value, block.id)
  if (duplicate != null) {
    refuse(formError('routes_nameExists', { name: duplicate.name }), 'name')
  }

  const areaFks = await areaAncestry(db, block.areaFk)

  const [route] = await db
    .insert(routes)
    .values({
      areaFks,
      areaIds: areaIdsOf(areaFks),
      blockFk: block.id,
      createdBy: user.id,
      description: blank(value.description),
      firstAscentYear: value.firstAscentYear,
      gradeFk: value.gradeFk,
      name: value.name,
      rating: value.rating,
      regionFk: block.regionFk,
    })
    .returning()

  // Seeds userGradeFk/userRating from the route's own grade (no ascent votes yet),
  // through the same SQL every other write path uses.
  await recalcUserGradeAndRating(db, route.id)

  const tags = allowedTags(regionTags(userRegions, block.regionFk), value.tags)
  if (tags.length > 0) {
    await db.insert(routesToTags).values(tags.map((tagFk) => ({ regionFk: block.regionFk, routeFk: route.id, tagFk })))
  }

  const resolvedFa = await resolveFirstAscensionists(db, value.firstAscensionists, block.regionFk, user.id)
  if (resolvedFa.length > 0) {
    await db
      .insert(routesToFirstAscensionists)
      .values(resolvedFa.map((fa) => ({ firstAscensionistFk: fa.id, regionFk: block.regionFk, routeFk: route.id })))
  }

  // Neither the name nor the block is stored: both are reachable through `routes`, which is
  // what real foreign keys buy over the polymorphic pair and its `parentEntity*` companion.
  await insertEvent(db, {
    actorFk: user.id,
    object: { id: route.id, type: 'route' },
    regionFk: block.regionFk,
    verb: 'create',
  })

  afterCommit(() =>
    notifyMentions({
      actorFk: user.id,
      body: value.description,
      object: { id: route.id, type: 'route' },
      regionFk: block.regionFk,
    }),
  )

  return { data: { id: route.id } }
}

/** A duplicate route name on the same block (blank names are fine, they render as
 *  `common_unnamed`), mirroring the block form's per-area check. */
export async function findDuplicateName(
  db: Context['db'],
  value: Pick<RouteFormValue, 'name'>,
  blockFk: number,
  excludeId?: number,
): Promise<Route | undefined> {
  if (value.name.length === 0) {
    return undefined
  }
  return db.query.routes.findFirst({
    where: (table, { and, eq, isNull, ne }) =>
      and(
        eq(table.name, value.name),
        eq(table.blockFk, blockFk),
        isNull(table.deletedAt),
        ...(excludeId == null ? [] : [ne(table.id, excludeId)]),
      ),
  })
}

const SCALARS = ['description', 'firstAscentYear', 'gradeFk', 'name', 'rating'] as const

// fallow-ignore-next-line complexity -- the per-field `was` compare (design D1), one branch per field inside one transaction
export async function updateRouteRow(
  { id, was, ...value }: z.output<typeof updateRouteSchema>,
  { afterCommit, db, user, userRegions }: Pick<Context, 'afterCommit' | 'db' | 'user' | 'userRegions'>,
  refuse: Refuse,
) {
  const route = await requireRowForm(
    () =>
      id == null
        ? Promise.resolve(undefined)
        : db.query.routes.findFirst({ where: and(eq(routes.id, id), isNull(routes.deletedAt)) }),
    (row) => canEditRoute(userRegions, row),
    formError('routes_notFound'),
  )

  const stored = {
    description: route.description,
    firstAscentYear: route.firstAscentYear,
    gradeFk: route.gradeFk,
    name: route.name,
    rating: route.rating,
  }
  const next = {
    description: value.description,
    firstAscentYear: value.firstAscentYear,
    gradeFk: value.gradeFk,
    name: value.name,
    rating: value.rating,
  }
  // Without `was` (a tab from before changed-fields saves) the whole form writes, as before.
  const { firstAscensionists: wasFa, tags: wasTags, ...wasScalars } = was ?? {}
  const { clashes, writes } = was == null ? { clashes: [], writes: SCALARS } : fieldsToWrite(stored, next, wasScalars)
  if (clashes.length > 0) {
    const field = clashes[0]
    const storedText =
      field === 'gradeFk' && stored.gradeFk != null
        ? await gradeName(db, stored.gradeFk, user.userSettings?.gradingScale ?? 'FB')
        : String(stored[field] ?? '')
    refuse(formError('routes_fieldChanged', { value: storedText }), field)
  }
  const wrote = (key: (typeof SCALARS)[number]) => writes.includes(key)

  if (wrote('name')) {
    const duplicate = await findDuplicateName(db, value, route.blockFk, route.id)
    if (duplicate != null) {
      refuse(formError('routes_nameExists', { name: duplicate.name }), 'name')
    }
  }

  const oldTagRows = await db.query.routesToTags.findMany({ where: eq(routesToTags.routeFk, route.id) })
  const oldTags = oldTagRows.map((row) => row.tagFk).sort()
  // `oldTags` joins the allowlist so an edit cannot strip a tag the region retired mid-session.
  const allowed = [...regionTags(userRegions, route.regionFk), ...oldTags]
  const newTags = [...new Set(allowedTags(allowed, value.tags))].sort()

  const oldFaRows = await db.query.routesToFirstAscensionists.findMany({
    where: eq(routesToFirstAscensionists.routeFk, route.id),
    with: { firstAscensionist: true },
  })

  if (was == null) {
    // A replacement, not a patch: both list diffs drop whatever the submit omits, so it has to
    // prove which lists it replaces. Read before the first write.
    const storedLists = routeListsFingerprint(
      oldTags,
      oldFaRows.map((row) => ({ name: row.firstAscensionist.name, userFk: row.firstAscensionist.userFk ?? undefined })),
    )
    if (value.known !== storedLists) {
      refuse(formError('routes_listsStale'))
    }
  }

  const columns = {
    description: blank(value.description),
    firstAscentYear: value.firstAscentYear ?? null,
    gradeFk: value.gradeFk ?? null,
    name: value.name,
    rating: value.rating ?? null,
  }
  if (writes.length > 0) {
    await db
      .update(routes)
      .set(Object.fromEntries(writes.map((key) => [key, columns[key]])))
      .where(eq(routes.id, route.id))
  }

  // The route's own grade/rating is one of the community votes.
  if (wrote('gradeFk') || wrote('rating')) {
    await recalcUserGradeAndRating(db, route.id)
  }

  // A whole-form edit replaces the stored list; a `was` edit applies its own adds and removes to it.
  const tagBase = was == null ? oldTags : wasTags
  let resultTags = oldTags
  if (tagBase != null) {
    const removed = tagBase.filter((tag) => !newTags.includes(tag) && oldTags.includes(tag))
    const added = newTags.filter((tag) => !tagBase.includes(tag) && !oldTags.includes(tag))
    if (removed.length > 0) {
      await db.delete(routesToTags).where(and(eq(routesToTags.routeFk, route.id), inArray(routesToTags.tagFk, removed)))
    }
    if (added.length > 0) {
      await db
        .insert(routesToTags)
        .values(added.map((tagFk) => ({ regionFk: route.regionFk, routeFk: route.id, tagFk })))
    }
    resultTags = [...oldTags.filter((tag) => !removed.includes(tag)), ...added].sort()
  }

  const oldFa = oldFaRows.map((row) => row.firstAscensionist)
  let resultFa: { name: string }[] = oldFa
  if (was == null) {
    const newFaRows = await resolveFirstAscensionists(db, value.firstAscensionists, route.regionFk, user.id)
    await relinkFirstAscensionists(
      db,
      route,
      oldFaRows.filter((row) => !newFaRows.some((fa) => fa.id === row.firstAscensionistFk)),
      newFaRows.filter((fa) => !oldFaRows.some((row) => row.firstAscensionistFk === fa.id)),
    )
    resultFa = newFaRows
  } else if (wasFa != null) {
    // Climbers match by name, case ignored, as `resolveFirstAscensionists` matches them.
    const key = climberKey
    const wasKeys = wasFa.map(key)
    const nowKeys = value.firstAscensionists.map(key)
    const added = await resolveFirstAscensionists(
      db,
      value.firstAscensionists.filter((climber) => !wasKeys.includes(key(climber))),
      route.regionFk,
      user.id,
    )
    const removedRows = oldFaRows.filter(
      (row) => wasKeys.includes(key(row.firstAscensionist)) && !nowKeys.includes(key(row.firstAscensionist)),
    )
    const addedRows = added.filter((fa) => !oldFaRows.some((row) => row.firstAscensionistFk === fa.id))
    await relinkFirstAscensionists(db, route, removedRows, addedRows)
    resultFa = [...oldFa.filter((fa) => !removedRows.some((row) => row.firstAscensionist === fa)), ...addedRows]
  }

  const names = (rows: { name: string }[]) =>
    rows
      .map((row) => row.name)
      .sort()
      .join(',')
  await createUpdateEvent(db, {
    actorFk: user.id,
    newEntity: {
      ...Object.fromEntries(writes.map((key) => [key, next[key]])),
      firstAscensionists: names(resultFa),
      tags: resultTags.join(','),
    },
    object: { id: route.id, type: 'route' },
    oldEntity: {
      ...Object.fromEntries(writes.map((key) => [key, stored[key]])),
      firstAscensionists: names(oldFa),
      tags: oldTags.join(','),
    },
    regionFk: route.regionFk,
  })

  if (wrote('description')) {
    afterCommit(() =>
      notifyMentions({
        actorFk: user.id,
        body: value.description,
        object: { id: route.id, type: 'route' },
        previousBody: route.description,
        regionFk: route.regionFk,
      }),
    )
  }

  return { data: { id: route.id } }
}

/** A grade as the reader's scale writes it, FB where that scale has no name for it. */
async function gradeName(db: Context['db'], id: number, scale: 'FB' | 'V') {
  const grade = await db.query.grades.findFirst({ where: eq(grades.id, id) })
  return grade?.[scale] ?? grade?.FB ?? ''
}

async function relinkFirstAscensionists(
  db: Context['db'],
  route: Route,
  removed: { id: number }[],
  added: { id: number }[],
) {
  if (removed.length > 0) {
    await db.delete(routesToFirstAscensionists).where(
      inArray(
        routesToFirstAscensionists.id,
        removed.map((row) => row.id),
      ),
    )
  }
  if (added.length > 0) {
    await db
      .insert(routesToFirstAscensionists)
      .values(added.map((fa) => ({ firstAscensionistFk: fa.id, regionFk: route.regionFk, routeFk: route.id })))
  }
}
