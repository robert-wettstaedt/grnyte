/** What the order and the ownership rule read of an ascent. */
interface Listed {
  createdBy: null | number
  dateTime: number | undefined
  /** Negative while it waits to upload. */
  id: number
}

/**
 * Newest-first split of a route's ascents into the signed-in climber's own and
 * everyone else's. The single source for the sort order and the ownership rule,
 * shared by the route detail preview and the full ascent list of both apps.
 */
export function splitAscents<T extends Listed>(
  ascents: readonly T[],
  userId: number | undefined,
): { community: T[]; mine: T[] } {
  const mine: T[] = []
  const community: T[] = []
  // A date has no time: on the same day, one waiting to upload (id < 0) is the newest, then serial ids rise.
  const sorted = [...ascents].sort(
    (a, b) => (b.dateTime ?? 0) - (a.dateTime ?? 0) || Number(b.id < 0) - Number(a.id < 0) || b.id - a.id,
  )
  for (const ascent of sorted) {
    ;(userId != null && ascent.createdBy === userId ? mine : community).push(ascent)
  }
  return { community, mine }
}
