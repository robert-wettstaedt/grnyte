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

const sameSet = (a: string[], b: string[]) => [...a].sort().join('\n') === [...b].sort().join('\n')
const climberKeys = (climbers: { name: string }[] = []) => climbers.map(climberKey)

/** The seeded value of every field this save changed; a list goes whole, so the server applies its diff (design D1). */
export function routeEditWas(seed: Seed, values: z.input<typeof routeActionSchema>): Was {
  return {
    ...wasOf(seed, values, ['description', 'firstAscentYear', 'gradeFk', 'name', 'rating']),
    // Not `wasOf`: it compares tags in their order, and any two lists of one climber read as equal.
    ...(sameSet(climberKeys(seed.firstAscensionists), climberKeys(values.firstAscensionists))
      ? {}
      : { firstAscensionists: seed.firstAscensionists }),
    ...(sameSet(seed.tags, values.tags ?? []) ? {} : { tags: seed.tags }),
  }
}
