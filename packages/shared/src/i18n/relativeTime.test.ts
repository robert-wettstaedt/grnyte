import { formatDateTime, formatDay, formatDayDate, formatLocalDate, formatUploadedAt } from '#i18n/relativeTime'
import { describe, expect, it } from 'vitest'

const now = Date.UTC(2026, 4, 21, 12, 0, 0) // 2026-05-21T12:00Z

/** The caller's own words, which only an age under a minute may print. */
const JUST_NOW = 'a moment ago'

describe('formatUploadedAt', () => {
  it('under a minute is the given text', () =>
    expect(formatUploadedAt(now - 59_000, now, 'en', JUST_NOW)).toBe(JUST_NOW))
  it('minutes', () => expect(formatUploadedAt(now - 3 * 60_000, now, 'en', JUST_NOW)).toBe('3 minutes ago'))
  it('a minute boundary', () => expect(formatUploadedAt(now - 60_000, now, 'en', JUST_NOW)).toBe('1 minute ago'))
  it('minutes truncate', () => expect(formatUploadedAt(now - 119_000, now, 'en', JUST_NOW)).toBe('1 minute ago'))
  it('hours', () => expect(formatUploadedAt(now - 2 * 3_600_000, now, 'en', JUST_NOW)).toBe('2 hours ago'))
  it('hours truncate', () => expect(formatUploadedAt(now - 119 * 60_000, now, 'en', JUST_NOW)).toBe('1 hour ago'))
  it('yesterday (numeric auto)', () =>
    expect(formatUploadedAt(now - 26 * 3_600_000, now, 'en', JUST_NOW)).toBe('yesterday'))
  it('days', () => expect(formatUploadedAt(now - 3 * 86_400_000, now, 'en', JUST_NOW)).toBe('3 days ago'))
  // Days count calendar days in the reader's zone, like the feed's day headers, not 24 h blocks.
  const at = (day: number, hour: number, minute = 0) => new Date(2026, 4, day, hour, minute).getTime()
  it('two calendar days back, 35 h ago', () =>
    expect(formatUploadedAt(at(19, 23), at(21, 10), 'en', JUST_NOW)).toBe('2 days ago'))
  it('yesterday at 00:01, 47 h ago', () =>
    expect(formatUploadedAt(at(20, 0, 1), at(21, 23), 'en', JUST_NOW)).toBe('yesterday'))
  it('seven calendar days back is a date', () =>
    expect(formatUploadedAt(at(14, 23), at(21, 1), 'en', JUST_NOW)).toBe('May 14'))
  it('absolute beyond a week', () =>
    expect(formatUploadedAt(now - 30 * 86_400_000, now, 'en', JUST_NOW)).toBe('Apr 21'))
  it('a date in German', () => expect(formatUploadedAt(at(14, 23), at(21, 1), 'de', JUST_NOW)).toBe('14. Mai'))
  const local = (y: number, mo: number, d: number, h: number) => new Date(y, mo, d, h).getTime()
  it('last year keeps the year', () =>
    expect(formatUploadedAt(local(2025, 11, 31, 23), local(2026, 0, 8, 1), 'en', JUST_NOW)).toBe('Dec 31, 2025'))
  it('this year drops it from Jan 1', () =>
    expect(formatUploadedAt(local(2026, 0, 1, 0), local(2026, 0, 9, 12), 'en', JUST_NOW)).toBe('Jan 1'))

  it('never reads as the future', () => expect(formatUploadedAt(now + 8_000, now, 'en', JUST_NOW)).toBe(JUST_NOW))
})

describe('formatDay', () => {
  // Ascent dates are pg `date` values synced as UTC midnight; `now` is any moment
  // during the local day. The label must follow calendar days, not 24h windows.
  const noon = new Date(2026, 6, 12, 12, 0).getTime()
  const utcDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

  it('today', () => expect(formatDay(utcDay('2026-07-12'), noon, 'en')).toBe('today'))
  it('yesterday', () => expect(formatDay(utcDay('2026-07-11'), noon, 'en')).toBe('yesterday'))
  it('recent days', () => expect(formatDay(utcDay('2026-07-08'), noon, 'en')).toBe('4 days ago'))
  it('absolute beyond a week', () => expect(formatDay(utcDay('2026-06-27'), noon, 'en')).toBe('Jun 27'))
  it('last year keeps the year', () =>
    expect(formatDay(utcDay('2025-12-31'), new Date(2026, 0, 8, 12).getTime(), 'en')).toBe('Dec 31, 2025'))
  it('this year drops it from Jan 1', () =>
    expect(formatDay(utcDay('2026-01-01'), new Date(2026, 0, 9, 12).getTime(), 'en')).toBe('Jan 1'))

  // vitest.config.ts pins the suite to TZ=UTC, which once masked two real bugs:
  // absolute dates shifting a day west of UTC, and "today" reading as "tomorrow"
  // at UTC+12. Swap the zone per test so the calendar-day math stays honest.
  const withTZ = (tz: string, fn: () => void) => {
    const prev = process.env.TZ
    process.env.TZ = tz
    try {
      fn()
    } finally {
      process.env.TZ = prev
    }
  }

  it('west of UTC keeps the calendar date', () =>
    withTZ('America/New_York', () => {
      const localNoon = new Date(2026, 6, 12, 12, 0).getTime()
      expect(formatDay(utcDay('2026-07-12'), localNoon, 'en')).toBe('today')
      // Fresh locales: the `en` formatters above were memoised under TZ=UTC. These are built in
      // New York, so they fail if a UTC formatter loses its `timeZone` ("26 Jun", "30 Dec 2025").
      expect(formatDay(utcDay('2026-06-27'), localNoon, 'en-GB')).toBe('27 Jun')
      expect(formatDay(utcDay('2025-12-31'), localNoon, 'en-IE')).toBe('31 Dec 2025')
    }))
  // Kiritimati at half past midnight, not Auckland at noon. Auckland in July is UTC+12, where
  // local noon IS the UTC midnight the stored date already names, so the raw-millisecond
  // difference and the calendar-day difference agree and the bug walks straight through. At
  // UTC+14 in the small hours they diverge by more than half a day, so a `formatDay` that
  // skipped `calendarDay` rounds to +1 and reads "tomorrow".
  it('far east of UTC, today stays today', () =>
    withTZ('Pacific/Kiritimati', () => {
      const earlyHours = new Date(2026, 6, 12, 0, 30).getTime()
      expect(formatDay(utcDay('2026-07-12'), earlyHours, 'en')).toBe('today')
      expect(formatDay(utcDay('2026-07-11'), earlyHours, 'en')).toBe('yesterday')
    }))
})

describe('formatDateTime', () => {
  const moment = new Date(2026, 11, 7, 14, 32).getTime()
  // Engines differ on the space before the meridiem (U+202F or U+0020).
  it('date and time in English', () =>
    expect(formatDateTime(moment, 'en').replace(/\s/g, ' ')).toBe('Dec 7, 2026, 2:32 PM'))
  it('date and time in German', () => expect(formatDateTime(moment, 'de')).toBe('07.12.2026, 14:32'))
})

describe('formatDayDate', () => {
  // The day of the ascent beside a relative clock: always a date, so the two never read alike.
  const noon = new Date(2026, 6, 12, 12, 0).getTime()
  const utcDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

  it('yesterday is still a date', () => expect(formatDayDate(utcDay('2026-07-11'), noon, 'en')).toBe('Jul 11'))
  it('in German', () => expect(formatDayDate(utcDay('2026-07-11'), noon, 'de')).toBe('11. Juli'))
  it('last year keeps the year', () =>
    expect(formatDayDate(utcDay('2025-12-31'), new Date(2026, 0, 2, 12).getTime(), 'en')).toBe('Dec 31, 2025'))
})

describe('past-year dates keep the short month', () => {
  const utcDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`)
  const january = new Date(2026, 0, 8, 12).getTime()
  it('a date-only value in German', () => expect(formatDay(utcDay('2025-12-31'), january, 'de')).toBe('31. Dez. 2025'))
  it('a moment in German', () =>
    expect(formatUploadedAt(new Date(2025, 11, 31, 23).getTime(), january, 'de', JUST_NOW)).toBe('31. Dez. 2025'))
})

describe('formatLocalDate', () => {
  // A moment's day in the reader's zone, always with the year: a notice is a record.
  const lateEvening = new Date(2026, 11, 7, 23, 30).getTime()
  it('in English', () => expect(formatLocalDate(lateEvening, 'en')).toBe('Dec 7, 2026'))
  it('in German', () => expect(formatLocalDate(lateEvening, 'de')).toBe('7. Dez. 2026'))
})
