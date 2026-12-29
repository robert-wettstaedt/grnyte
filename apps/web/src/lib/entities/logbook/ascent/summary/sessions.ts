import type { AscentDay } from '@grnyte/shared/entities/logbook/ascent/days'

/** Per-day ascent counts (day epoch millis → count), for the contribution calendar. */
export function dayCounts(days: readonly AscentDay<unknown>[]): Map<number, number> {
  return new Map(days.map(({ ascents, day }) => [day, ascents.length]))
}
