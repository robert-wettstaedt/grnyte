import * as z from '@grnyte/shared/forms/zod'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'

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

export type ForecastRefresh = z.output<typeof forecastRefreshSchema>
