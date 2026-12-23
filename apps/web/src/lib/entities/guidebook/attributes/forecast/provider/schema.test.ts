import { describe, expect, it } from 'vitest'
import { dailyAnswer, hourlyAnswer, lookupAnswer } from './schema'

const hour = {
  condiscore: 3.4,
  humidity_pct: 62,
  rain_mm: 0,
  temperature_c: 8.4,
  valid_at: '2026-12-21T09:00:00.000Z',
  wind_speed_kmh: 11.5,
}
const crag = { crag_id: 7, crag_name: 'Testing Slab', timezone: 'Europe/Zurich' }

describe('hourlyAnswer', () => {
  it('reads a full record', () => {
    expect(hourlyAnswer.parse({ data: [hour] })).toEqual([
      { at: '2026-12-21T09:00:00.000Z', humidity: 62, rain: 0, score: 3.4, temperature: 8.4, wind: 11.5 },
    ])
  })

  it('reads null and missing values as unavailable, never as zero', () => {
    expect(hourlyAnswer.parse({ data: [{ humidity_pct: null, valid_at: hour.valid_at }] })).toEqual([
      { at: '2026-12-21T09:00:00.000Z', humidity: null, rain: null, score: null, temperature: null, wind: null },
    ])
  })

  it('reads a time with an offset, stored in UTC', () => {
    expect(hourlyAnswer.parse({ data: [{ ...hour, valid_at: '2026-12-21T09:00:00+01:00' }] })[0].at).toBe(
      '2026-12-21T08:00:00.000Z',
    )
  })

  it('stores a time at one length, whatever was sent', () => {
    const at = `2026-12-21T09:00:00.${'0'.repeat(5000)}Z`
    expect(hourlyAnswer.parse({ data: [{ ...hour, valid_at: at }] })[0].at).toBe('2026-12-21T09:00:00.000Z')
  })

  it('refuses more hours than a day can hold', () => {
    expect(hourlyAnswer.safeParse({ data: Array(25).fill(hour) }).success).toBe(true)
    expect(hourlyAnswer.safeParse({ data: Array(100).fill(hour) }).success).toBe(false)
  })

  it('refuses a day without hours', () => {
    expect(hourlyAnswer.safeParse({ data: [] }).success).toBe(false)
  })
})

describe('dailyAnswer', () => {
  const day = {
    daytime_condiscore: 2.9,
    explanation: { reason: 'Cold and dry.' },
    sunrise_at: '2026-12-21T07:05:00Z',
    sunset_at: '2026-12-21T15:40:00Z',
    temperature_max_c: 6,
    temperature_min_c: -3,
  }

  it('reads a full record', () => {
    expect(dailyAnswer.parse({ data: [day] })).toEqual({
      explanation: 'Cold and dry.',
      high: 6,
      low: -3,
      score: 2.9,
      sunrise: '2026-12-21T07:05:00.000Z',
      sunset: '2026-12-21T15:40:00.000Z',
    })
  })

  it('reads a day without an explanation or sun times', () => {
    expect(dailyAnswer.parse({ data: [{ daytime_condiscore: 1, explanation: null }] })).toEqual({
      explanation: null,
      high: null,
      low: null,
      score: 1,
      sunrise: null,
      sunset: null,
    })
  })

  it('reads an unreadable sun time as unavailable and keeps the rest of the day', () => {
    expect(dailyAnswer.parse({ data: [{ ...day, sunrise_at: 'soon' }] })).toMatchObject({ score: 2.9, sunrise: null })
  })

  // Postgres refuses both in jsonb: a NUL, and half of a character cut in two.
  it('stores an explanation the database accepts', () => {
    const cut = dailyAnswer.parse({ data: [{ ...day, explanation: { reason: `a\0${'x'.repeat(1997)}🧊` } }] })
    expect(cut.explanation).toBe(`a${'x'.repeat(1997)}🧊`.slice(0, 1998) + '\uFFFD')
  })

  it('cuts an over-long explanation', () => {
    const long = dailyAnswer.parse({ data: [{ ...day, explanation: { reason: 'x'.repeat(5000) } }] })
    expect(long.explanation).toHaveLength(2000)
  })
})

describe('lookupAnswer', () => {
  it('reads the nearest crag', () => {
    expect(lookupAnswer.parse({ data: [crag] })).toEqual({ id: 7, name: 'Testing Slab', timezone: 'Europe/Zurich' })
  })

  it('reads an empty answer as no crag', () => {
    expect(lookupAnswer.parse({ data: [] })).toBeNull()
  })

  it.each([undefined, 1.5, -7, 0, 3_000_000_000, '7/../../secrets'])('refuses crag_id %s', (crag_id) => {
    expect(lookupAnswer.safeParse({ data: [{ ...crag, crag_id }] }).success).toBe(false)
  })

  it('drops a timezone the runtime does not know', () => {
    expect(lookupAnswer.parse({ data: [{ ...crag, timezone: 'Mars/Olympus' }] })?.timezone).toBeNull()
  })

  it('drops a NUL from the name', () => {
    expect(lookupAnswer.parse({ data: [{ ...crag, crag_name: 'Testing\0 Slab' }] })?.name).toBe('Testing Slab')
  })

  it('cuts an over-long name', () => {
    expect(lookupAnswer.parse({ data: [{ ...crag, crag_name: 'x'.repeat(500) }] })?.name).toHaveLength(200)
  })
})
