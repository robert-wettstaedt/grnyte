import { formError } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { storedName } from '$lib/entities/feed/event/card/text/storedName'
import { createUpdateEvent } from '$lib/entities/feed/event/emit/event.server'
import { routeExternalResources, routes, topoRoutes, type Route } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { byIdOrUuid } from '$lib/infra/remote/access/require.server'
import { before, resolved } from '@grnyte/shared/entities/device/mergeFields'
import { canDeleteRoute, canEditRoute } from '@grnyte/shared/entities/guidebook/route/permissions'
import { mergeRoutesSchema } from '@grnyte/shared/entities/guidebook/route/schema'
import { error } from '@sveltejs/kit'
import { eq } from 'drizzle-orm'
import { stampDeletedAt } from '../../area/model/area.server'
import { mergePair, refuseChangedSurvivor, refuseNewConflicts, type MergeRefuse } from '../../merge/model/pair.server'
import { repoint, repointLevel } from '../../merge/write/repoint.server'
import { recalcUserGradeAndRating } from '../attributes/user-grade.server'
import { knownOffBlockLines, linesOffBlock } from './move.server'

// Every field the person may choose, so a new one cannot be dropped here unnoticed.
const ROUTE_MERGE_FIELDS = Object.keys(mergeRoutesSchema.shape.values.shape) as (keyof z.output<
  typeof mergeRoutesSchema
>['values'])[]

type Plan = { source: Route; survivor: Route }

/** The caller's half: gates on both stored rows, the survivor's own fields, the event, the retirement. */
export async function planRouteMerge(
  { sourceId, survivorId, topoLines, values, was }: z.output<typeof mergeRoutesSchema>,
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
  refuse: MergeRefuse,
): Promise<null | Plan> {
  const pair = await mergePair(
    db,
    'routes',
    (id) => db.query.routes.findFirst({ where: byIdOrUuid(routes, id) }),
    { sourceId, survivorId },
    {
      canDelete: (row) => canDeleteRoute(userRegions, user.id, row),
      canEdit: (row) => canEditRoute(userRegions, row),
      notFound: formError('routes_notFound'),
    },
  )
  if (pair == null) return null
  const { source, survivor } = pair
  const offBlock = linesOffBlock(db, [source.id], survivor.blockFk)
  if ((await knownOffBlockLines(db, offBlock, topoLines)) == null) {
    error(409, formError('merges_topoLinesChanged'))
  }

  const patch = resolved(survivor, source, ROUTE_MERGE_FIELDS, values) as Partial<Route>
  await refuseChangedSurvivor(db, 'routes', survivor, patch, was, refuse)
  await refuseNewConflicts(db, 'routes', { source, survivor }, ROUTE_MERGE_FIELDS, Object.keys(values), was, refuse)
  if (Object.keys(patch).length > 0)
    await db
      .update(routes)
      .set({
        description: patch.description,
        firstAscentYear: patch.firstAscentYear,
        gradeFk: patch.gradeFk,
        name: patch.name,
        rating: patch.rating,
      } satisfies Record<keyof typeof values, unknown>)
      .where(eq(routes.id, survivor.id))

  await createUpdateEvent(db, {
    actorFk: user.id,
    newEntity: { mergedFrom: storedName(source.name), ...patch },
    object: { id: survivor.id, type: 'route' },
    oldEntity: { mergedFrom: null, ...before(survivor, patch) },
    regionFk: survivor.regionFk,
  })
  await stampDeletedAt(db, { routeIds: [source.id] }, new Date(), null)
  await db.update(routes).set({ mergedInto: survivor.id }).where(eq(routes.id, source.id))

  return { source, survivor: { ...survivor, ...patch } }
}

/** The privileged half: everything other people attached to the source, now on the survivor. */
export async function repointRouteMerge(
  db: Context['db'],
  { source, survivor }: Plan,
  { afterCommit, user }: Pick<Context, 'afterCommit' | 'user'>,
) {
  // Lines on another block's topo trace rock the survivor is not on.
  await db.delete(topoRoutes).where(linesOffBlock(db, [source.id], survivor.blockFk))
  await repoint(db, 'topo_routes', 'route_fk', source.id, survivor.id, { key: ['topo_fk'] })
  await repoint(db, 'ascents', 'route_fk', source.id, survivor.id)
  await repoint(db, 'files', 'route_fk', source.id, survivor.id)
  await repoint(db, 'routes_to_tags', 'route_fk', source.id, survivor.id, { key: ['tag_fk'] })
  await repoint(db, 'routes_to_first_ascensionists', 'route_fk', source.id, survivor.id, {
    key: ['first_ascensionist_fk'],
  })
  // The survivor's external links win; the source's move over only when it has none.
  if (survivor.externalResourcesFk == null && source.externalResourcesFk != null) {
    await db
      .update(routeExternalResources)
      .set({ routeFk: survivor.id })
      .where(eq(routeExternalResources.id, source.externalResourcesFk))
    await db.update(routes).set({ externalResourcesFk: source.externalResourcesFk }).where(eq(routes.id, survivor.id))
    await db.update(routes).set({ externalResourcesFk: null }).where(eq(routes.id, source.id))
  }
  await repointLevel(db, 'routes', source.id, survivor, { afterCommit, user })
  await recalcUserGradeAndRating(db, survivor.id)
}
