import type { ParsedRouteFilter } from '#map/explore/filter'

/** The part of a filter only the reader's own ascents and favourites answer, as a test for one route id. */
export function ownRoutes(
  { ascentStatus, favoritesOnly }: ParsedRouteFilter,
  ascents: readonly { routeFk: number; type: string }[],
  favourites: Iterable<number>,
): (routeId: number) => boolean {
  const sent = new Set<number>()
  const attempted = new Set<number>()
  for (const { routeFk, type } of ascents) (type === 'attempt' ? attempted : sent).add(routeFk)
  const favourite = new Set(favourites)
  return (id) => {
    if (favoritesOnly && !favourite.has(id)) return false
    if (ascentStatus === 'done') return sent.has(id)
    if (ascentStatus === 'todo') return !sent.has(id)
    if (ascentStatus === 'project') return attempted.has(id) && !sent.has(id)
    return true
  }
}
