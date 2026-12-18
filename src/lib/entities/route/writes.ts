import type { RemovalInput } from '$lib/entities/moderation/dto'
import type * as z from '$lib/forms/zod'
import { getPowerSync } from '$lib/powersync/db.svelte'
import { nidOf } from '$lib/powersync/queue'
import { whileDeleting } from '$lib/sync/deleting.svelte'
import { mutators } from '$lib/sync/mutators'
import { write } from '$lib/sync/write'
import { entityHref } from '../href'
import type {
  DeleteRouteSnapshot,
  mergeRoutesSchema,
  moveRoutesSchema,
  restoreRouteSchema,
  RouteFormInput,
  updateRouteSchema,
} from './dto'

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
  write(mutators.routes.update({ ...values, was }), { redirectTo: entityHref('routes', Number(values.id)) })

export const deleteRoute = (route: { blockFk: number; id: number }, removal?: RemovalInput) =>
  whileDeleting('routes', route.id, () =>
    write<DeleteRouteSnapshot>(mutators.routes.delete({ id: route.id, removal }), {
      redirectTo: entityHref('blocks', route.blockFk),
    }),
  )

export const restoreRoute = (snapshot: z.input<typeof restoreRouteSchema>) =>
  write<{ routeId: number }>(mutators.routes.restore(snapshot), {
    redirectTo: ({ routeId }) => entityHref('routes', routeId),
  })

/** Answers each moved route's previous block, which is what its Undo moves them back to. */
export const moveRoutes = (values: z.input<typeof moveRoutesSchema>) =>
  write<{ previous: { blockId: number; id: number }[] }>(mutators.routes.move(values))

/** Lands on the survivor: the source is gone once this answers. */
export const mergeRoutes = (values: z.input<typeof mergeRoutesSchema>) =>
  write(mutators.routes.merge(values), { redirectTo: entityHref('routes', values.survivorId) })
