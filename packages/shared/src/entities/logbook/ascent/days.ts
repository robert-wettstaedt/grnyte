import { newestFirst, type Dated } from '#entities/logbook/ascent/list'

export interface AscentDay<T> {
  ascents: T[]
  /** UTC midnight, as the ascents' `dateTime`. */
  day: number
}

/** A climber's ascents under the day they are dated, newest first in both. One without a date has no day to stand under. */
export function groupByDay<T extends Dated>(ascents: readonly T[]): AscentDay<T>[] {
  const days = new Map<number, T[]>()
  for (const ascent of [...ascents].sort(newestFirst)) {
    if (ascent.dateTime == null) continue
    const day = days.get(ascent.dateTime)
    if (day == null) days.set(ascent.dateTime, [ascent])
    else day.push(ascent)
  }
  return [...days].map(([day, dated]) => ({ ascents: dated, day }))
}

/** Ascents per day (day → count), for the activity calendar. */
export const dayCounts = (days: readonly AscentDay<unknown>[]): Map<number, number> =>
  new Map(days.map(({ ascents, day }) => [day, ascents.length]))
