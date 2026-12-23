import * as z from '@grnyte/shared/forms/zod'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import type { ForecastDay, ForecastHour } from '../provider/schema'

/** `detail` also asks for the day cards of the forecast screen. */
export const forecastRefreshSchema = z.object({
  detail: z.boolean(),
  id: z.int().check(z.positive()),
  kind: z.enum(['area', 'block', 'route']),
})

/** The days with a day card, from `today` on: what a page shows, holds a place for, and asks the server for. On the
 *  calendar, not 24 hours on: a crag's day has 23 or 25 of them when the clocks change. */
export const cardDays = (today: string): string[] =>
  [0, 1, 2].map((ahead) => new Date(Date.parse(today) + ahead * DAY_MS).toISOString().slice(0, 10))

/** What a page's forecast shows from the rows on the device, days that have passed in the crag's timezone left out. */
export interface Forecast {
  /** The CondiCaster crag's name; undefined without a match, or before anything was fetched for it. */
  crag: string | undefined
  /** The hour that is running. */
  current: ForecastHour | undefined
  days: (ForecastDay & { date: string })[]
  /** When the oldest of `days` was fetched. */
  daysFetchedAt: number | undefined
  /** Whether the server would have something to fetch: for the pill, and for the forecast screen with its day cards. */
  due: { detail: boolean; summary: boolean }
  /** Today, by the hour. */
  hours: ForecastHour[]
  hoursFetchedAt: number | undefined
  timezone: string
  /** The day at the crag, as `yyyy-mm-dd`. */
  today: string
}

export type ForecastRefresh = z.output<typeof forecastRefreshSchema>
