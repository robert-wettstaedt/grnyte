import type { RouteAscent } from '../model/dto'

/**
 * Newest-first split of a route's ascents into the signed-in climber's own and
 * everyone else's. The single source for the sort order and the ownership rule,
 * shared by the route detail preview and the full ascent list.
 */
export function splitAscents(
  ascents: readonly RouteAscent[],
  userId: number | undefined,
): { community: RouteAscent[]; mine: RouteAscent[] } {
  const mine: RouteAscent[] = []
  const community: RouteAscent[] = []
  // A date has no time: on the same day, one waiting to upload (id < 0) is the newest, then serial ids rise.
  const sorted = [...ascents].sort(
    (a, b) => (b.dateTime ?? 0) - (a.dateTime ?? 0) || Number(b.id < 0) - Number(a.id < 0) || b.id - a.id,
  )
  for (const ascent of sorted) {
    ;(userId != null && ascent.createdBy === userId ? mine : community).push(ascent)
  }
  return { community, mine }
}
