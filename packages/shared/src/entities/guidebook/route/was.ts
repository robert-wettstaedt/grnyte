import { climberKey } from '#entities/guidebook/route/climbers'
import type { routeActionSchema, updateRouteSchema } from '#entities/guidebook/route/schema'
import { wasOf } from '#forms/was'
import type * as z from '#forms/zod'

/** What the form opened with, in the shape its inputs hold. */
type Seed = Required<Omit<Was, 'firstAscensionists' | 'tags'>> & {
  firstAscensionists: NonNullable<Was['firstAscensionists']>
  tags: string[]
}

type Was = z.input<typeof updateRouteSchema>['was']

/** Whether two lists hold the same tags, in any order. */
export const sameTags = (a: readonly string[], b: readonly string[]) =>
  [...a].sort().join('\n') === [...b].sort().join('\n')

type Climbers = readonly { name: string }[]

/** Whether two lists name the same people, in any order. */
export const sameFirstAscensionists = (a: Climbers = [], b: Climbers = []) =>
  sameTags(a.map(climberKey), b.map(climberKey))

/** The seeded value of every field this save changed; a list goes whole, so the server applies its diff (design D1). */
export function routeEditWas(seed: Seed, values: Omit<z.input<typeof routeActionSchema>, 'blockId'>): Was {
  return {
    ...wasOf(seed, values, ['description', 'firstAscentYear', 'gradeFk', 'name', 'rating']),
    // Not `wasOf`: it compares tags in their order, and any two lists of one climber read as equal.
    ...(sameFirstAscensionists(seed.firstAscensionists, values.firstAscensionists)
      ? {}
      : { firstAscensionists: seed.firstAscensionists }),
    ...(sameTags(seed.tags, values.tags ?? []) ? {} : { tags: seed.tags }),
  }
}
