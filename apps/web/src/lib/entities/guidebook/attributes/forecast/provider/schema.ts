/** What CondiCaster answers (https://condicaster.wtf/api-info), cut to the fields the app shows.
 *  Imports nothing from `$lib` or `$env`: `scripts/condicaster-shape.ts` loads it under `tsx`. */
import * as z from '@grnyte/shared/forms/zod'
import { isTimezone } from '@grnyte/shared/i18n/relativeTime'

export const CONDICASTER_API = 'https://condicaster-api.wtf/api/v1'

/** The user agent tells CondiCaster's operator whose requests these are. */
export const condicasterHeaders = (key: string) => ({
  authorization: `Bearer ${key}`,
  'user-agent': 'grnyte/1.0',
})

export interface CondicasterCrag {
  id: number
  name: string
  timezone: null | string
}

/** One crag-local day; null is "unavailable", never zero. */
export type ForecastDay = z.output<typeof dailyAnswer>

export type ForecastHour = z.output<typeof hourlyAnswer>[number]

const NAME_MAX = 200
const EXPLANATION_MAX = 2000

/** A `crag_id` is stored in a Postgres `integer`. */
const INTEGER_MAX = 2 ** 31 - 1
/** 25 on the day the clocks go back; anything far above it is no day. */
const HOURS_MAX = 48

const reading = z._default(z.nullable(z.number()), null)
const time = z.pipe(
  z.iso.datetime({ offset: true }),
  z.transform((sent) => new Date(sent).toISOString()),
)
const sunTime = z.catch(z._default(z.nullable(time), null), null)

export const cragFields = z.object({
  // The only value of theirs that enters a request path.
  crag_id: z.int().check(z.positive(), z.lte(INTEGER_MAX)),
  crag_name: z.string(),
  timezone: z._default(z.nullable(z.string()), null),
})

export const hourFields = z.object({
  condiscore: reading,
  humidity_pct: reading,
  rain_mm: reading,
  temperature_c: reading,
  valid_at: time,
  wind_speed_kmh: reading,
})

export const dayFields = z.object({
  daytime_condiscore: reading,
  // The docs do not name its keys; `reason` is read off a live answer, always in English.
  explanation: z._default(z.nullable(z.object({ reason: z._default(z.nullable(z.string()), null) })), null),
  sunrise_at: sunTime,
  sunset_at: sunTime,
  temperature_max_c: reading,
  temperature_min_c: reading,
})

export const lookupAnswer = z.pipe(
  z.object({ data: z.array(cragFields) }),
  z.transform(({ data: [crag] }): CondicasterCrag | null =>
    crag == null
      ? null
      : {
          id: crag.crag_id,
          name: storable(crag.crag_name, NAME_MAX),
          timezone: crag.timezone != null && isTimezone(crag.timezone) ? crag.timezone : null,
        },
  ),
)

export const hourlyAnswer = z.pipe(
  z.object({ data: z.array(hourFields).check(z.minLength(1), z.maxLength(HOURS_MAX)) }),
  z.transform(({ data }) =>
    data.map((hour) => ({
      at: hour.valid_at,
      humidity: hour.humidity_pct,
      rain: hour.rain_mm,
      score: hour.condiscore,
      temperature: hour.temperature_c,
      wind: hour.wind_speed_kmh,
    })),
  ),
)

export const dailyAnswer = z.pipe(
  z.object({ data: z.array(dayFields).check(z.minLength(1)) }),
  z.transform(({ data: [day] }) => ({
    explanation: day.explanation?.reason == null ? null : storable(day.explanation.reason, EXPLANATION_MAX),
    high: day.temperature_max_c,
    low: day.temperature_min_c,
    score: day.daytime_condiscore,
    sunrise: day.sunrise_at,
    sunset: day.sunset_at,
  })),
)

/** Postgres refuses a NUL in text, and in jsonb also the half of a character that cutting can leave. */
const storable = (text: string, max: number) => text.slice(0, max).replaceAll('\0', '').toWellFormed()
