import { applyClimbers } from '#entities/guidebook/route/climbers'
import { updateRouteSchema } from '#entities/guidebook/route/schema'
import { applyTags } from '#entities/guidebook/route/tags'
import * as z from '#forms/zod'
import { editedWords, nidOf, writeEdit, type QueueEntry } from '#queue/queue'
import { editEntry } from '#queue/subject'

type Args = z.input<typeof updateRouteSchema>

/** Editing a route joins the device queue: its changes show at once, the route marked until uploaded. */
export const routeQueue: QueueEntry<Args> = {
  apply: async (tx, args, account) => {
    const { id, was, ...value } = z.parse(updateRouteSchema, args)
    const routeId = await nidOf(tx, 'routes', id!)
    await writeEdit(
      tx,
      'routes',
      routeId,
      {
        description: ['description', value.description || null],
        firstAscentYear: ['first_ascent_year', value.firstAscentYear ?? null],
        gradeFk: ['grade_fk', value.gradeFk ?? null],
        name: ['name', value.name],
        rating: ['rating', value.rating ?? null],
      },
      was,
    )
    const { region_fk: regionFk } = await tx.get<{ region_fk: number }>('select region_fk from routes where nid = ?', [
      routeId,
    ])
    await applyTags(tx, routeId, regionFk, value.tags ?? [], was.tags)
    await applyClimbers(tx, routeId, regionFk, value.firstAscensionists, was.firstAscensionists, account)
  },
  ...editEntry('routes'),
  text: editedWords,
}
