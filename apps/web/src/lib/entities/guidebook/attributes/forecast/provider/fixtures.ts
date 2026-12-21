/** Written by hand from the documented field list, never recorded from the live service. */
import type * as z from '@grnyte/shared/forms/zod'
import type { dailyAnswer, hourlyAnswer, lookupAnswer } from './schema'

export const cragFixture: z.input<typeof lookupAnswer> = {
  data: [{ crag_id: 1, crag_name: 'Fixture Crag (not real)', timezone: 'UTC' }],
}

export const noCragFixture: z.input<typeof lookupAnswer> = { data: [] }

/** From -1 in the small hours to 1 in the afternoon. */
const warmth = (hour: number) => -Math.cos(((hour - 3) / 12) * Math.PI)

/** A wet night that dries into a good afternoon: a score in every band, over the 24 hours of a day. */
const SCORES = [
  0.9, 0.7, 0.4, 0.4, 0.4, 0.5, 0.8, 1.3, 1.9, 2.6, 3.4, 4, 4.4, 4.7, 4.9, 4.8, 4.5, 4.1, 3.7, 3.3, 3, 2.8, 2.5, 2.3,
]

export const hourlyFixture = (date: string): z.input<typeof hourlyAnswer> => ({
  data: Array.from({ length: 24 }, (_, hour) => ({
    valid_at: `${date}T${String(hour).padStart(2, '0')}:00:00Z`,
    ...(hour === 3
      ? { condiscore: null, humidity_pct: null, rain_mm: null, temperature_c: null, wind_speed_kmh: null }
      : {
          condiscore: SCORES[hour],
          humidity_pct: Math.round(74 - 18 * warmth(hour)),
          rain_mm: [0.4, 0.8, 1.6, 1.2, 0.6, 0.2][hour] ?? 0,
          temperature_c: Math.round((2.6 + 5 * warmth(hour)) * 10) / 10,
          wind_speed_kmh: Math.round(11 + 5 * warmth(hour - 2)),
        }),
  })),
})

const DAYS = [
  { daytime_condiscore: 4.1, explanation: { reason: 'Cold and dry, with sun until noon.' } },
  { daytime_condiscore: 2.2, explanation: { reason: 'Rain in the morning.' } },
  { daytime_condiscore: null, explanation: null },
]

export const dailyFixture = (date: string): z.input<typeof dailyAnswer> => ({
  data: [
    {
      ...DAYS[Number(date.slice(-2)) % DAYS.length],
      sunrise_at: `${date}T07:05:00Z`,
      sunset_at: `${date}T15:40:00Z`,
      temperature_max_c: 7.6,
      temperature_min_c: -2.4,
    },
  ],
})
