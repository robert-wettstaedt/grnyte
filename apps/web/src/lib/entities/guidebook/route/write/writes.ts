import type * as z from '$lib/components/forms/validation/zod'
import type { Deletion } from '$lib/entities/moderation/moderation/model/dto'
import { entityHref } from '$lib/entities/ref/href'
import { getPowerSync } from '$lib/sync/powersync/db/db.svelte'
import { whileDeleting } from '$lib/sync/resource/deleting.svelte'
import { write } from '$lib/sync/write/write'
import { undoOfQueued } from '$lib/sync/write/writeResult'
import { mutators } from '$lib/sync/zero/mutators'
import type { updateRouteSchema } from '@grnyte/shared/entities/guidebook/route/schema'
import { nidOf } from '@grnyte/shared/queue/queue'
import type {
  DeleteRouteSnapshot,
  mergeRoutesSchema,
  moveRoutesSchema,
  restoreRouteSchema,
  RouteFormInput,
} from '../model/dto'

/** Queued under its device id, so it lands on the new route's page offline too, and a queued one answers with its
 *  device nid. `direct` when the answer is needed at once (photos to attach): never queued, refused offline. */
export async function createRoute(values: RouteFormInput & { uuid: string }, { direct = false } = {}) {
  const result = await write<{ id: number }>(mutators.routes.create(values), {
    direct,
    redirectTo: entityHref('routes', values.uuid),
  })
  return result.queued ? { ...result, data: { id: await nidOf(getPowerSync(), 'routes', values.uuid) } } : result
}

export const updateRoute = (values: RouteFormInput, was: NonNullable<z.input<typeof updateRouteSchema>['was']>) =>
  write(mutators.routes.update({ ...values, was }), { redirectTo: entityHref('routes', values.id!) })

/** Queued by its uuid, unless a moderator removes it. */
export const deleteRoute = (...[route, removal]: Deletion<{ blockFk: number; id: number }>) =>
  whileDeleting('routes', route.id, async () => {
    const id = 'uuid' in route ? route.uuid : route.id
    const result = await write<DeleteRouteSnapshot>(mutators.routes.delete({ id, removal }), {
      direct: removal != null,
      redirectTo: entityHref('blocks', route.blockFk),
    })
    return undoOfQueued(result, { mode: 'soft', routeId: id })
  })

export const restoreRoute = (snapshot: z.input<typeof restoreRouteSchema>) =>
  write(mutators.routes.restore(snapshot), { redirectTo: () => entityHref('routes', snapshot.routeId) })

/** Answers each moved route's previous block, which is what its Undo moves them back to. */
export const moveRoutes = (values: z.input<typeof moveRoutesSchema>) =>
  write<{ linesRemoved: number; previous: { blockId: number | string; id: number | string }[] }>(
    mutators.routes.move(values),
  )

/** Queued by both rows' uuids; lands on the survivor's page, `survivor` its page id. */
export const mergeRoutes = (values: z.input<typeof mergeRoutesSchema>, survivor: number) =>
  write(mutators.routes.merge(values), { redirectTo: entityHref('routes', survivor) })
