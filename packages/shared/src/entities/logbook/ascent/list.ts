/** What the order reads of an ascent. */
export interface Dated {
  createdAt: number | undefined
  dateTime: number | undefined
  /** Negative while it waits to upload. */
  id: number
}

/** A date has no time: on the same day, one waiting to upload (id < 0) is the newest, then serial ids rise. The ids of
 *  those waiting are random, so among them the time they were logged decides. */
export const newestFirst = (a: Dated, b: Dated) =>
  (b.dateTime ?? 0) - (a.dateTime ?? 0) ||
  Number(b.id < 0) - Number(a.id < 0) ||
  (a.id < 0 ? (b.createdAt ?? 0) - (a.createdAt ?? 0) : b.id - a.id)

/**
 * Newest-first split of a route's ascents into the signed-in climber's own and
 * everyone else's. The single source for the sort order and the ownership rule,
 * shared by the route detail preview and the full ascent list of both apps.
 */
export function splitAscents<T extends Dated & { createdBy: null | number }>(
  ascents: readonly T[],
  userId: number | undefined,
): { community: T[]; mine: T[] } {
  const mine: T[] = []
  const community: T[] = []
  for (const ascent of [...ascents].sort(newestFirst)) {
    ;(userId != null && ascent.createdBy === userId ? mine : community).push(ascent)
  }
  return { community, mine }
}
