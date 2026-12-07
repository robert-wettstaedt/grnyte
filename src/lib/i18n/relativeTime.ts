import { m } from '$lib/paraglide/messages'
import type { Locale } from '$lib/paraglide/runtime'

/** One day in milliseconds, for durations stated in days. */
export const DAY_MS = 86_400_000

/**
 * Intl formatters are costly to construct and free to reuse: on Node 24, building a
 * `RelativeTimeFormat` and formatting once measures ~9 µs against ~0.3 µs for a reused one, and the
 * `DateTimeFormat` variant ~27 µs. `state/now.svelte.ts` ticks a shared clock every 15 s and on
 * every `visibilitychange`, which re-runs every relative label in the feed, the logbook and the
 * inbox at once, so a screenful of them is milliseconds of main thread per tick on a phone.
 *
 * Keyed by locale rather than held as one module-level formatter because the locale is a runtime
 * value: paraglide can switch it mid-session, and a singleton built on the first reader's locale
 * would quietly format the second reader's labels in it.
 *
 * A cached formatter also pins the runtime timezone at construction. That is right for a session (a
 * device's zone does not move under a running page) but it means a test that swaps `process.env.TZ`
 * cannot expect the local-zone formatter below to follow it.
 */
const perLocale = <T>(create: (locale: string) => T): ((locale: string) => T) => {
  const cache = new Map<string, T>()
  return (locale) => {
    const cached = cache.get(locale)
    if (cached != null) {
      return cached
    }
    const created = create(locale)
    cache.set(locale, created)
    return created
  }
}

// Short month, not `dateStyle: 'medium'`, which is numeric in German (31.12.2025) beside "31. Okt.".
const utcDateFormat = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC', year: 'numeric' }),
)
const localDateFormat = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
)
const utcThisYearFormat = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }),
)
const localThisYearFormat = perLocale((locale) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }))
const dateTimeFormat = perLocale(
  (locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }),
)
const relativeFormat = perLocale((locale) => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }))

/**
 * The local calendar day a moment falls on, as the UTC-midnight stamp every date-only value in
 * the app is stored and formatted as.
 *
 * One conversion, because getting it wrong is invisible until somebody reads the app from another
 * timezone: a moment formatted in UTC lands on the day before for every reader west of Greenwich,
 * and a date-only value compared as a distance in milliseconds is a day out on both sides of it.
 * The feed's dividers, the inbox's, the contribution calendar and a card's climb line all ask this
 * same question.
 */
export function calendarDay(at: number): number {
  const local = new Date(at)
  return Date.UTC(local.getFullYear(), local.getMonth(), local.getDate())
}

/**
 * The absolute form of a date-only value: "Aug 3, 2026".
 *
 * In UTC, because the value names a calendar date stored as UTC midnight; formatting it in the
 * viewer's zone shifts it a day for everyone west of Greenwich. Always with the year; the
 * year-dropping form is {@link formatDayDate}.
 */
export function formatDate(timestamp: number, locale: string): string {
  return utcDateFormat(locale).format(timestamp)
}

/** The exact moment in the reader's zone, "Dec 7, 2026, 2:32 PM": hover titles and audit screens. */
export function formatDateTime(timestamp: number, locale: string): string {
  return dateTimeFormat(locale).format(timestamp)
}

/**
 * For a date-only value (a pg `date` synced as UTC-midnight millis, e.g. an ascent's
 * `dateTime`): never finer than a calendar day. "today" / "yesterday" / "3 days ago"
 * within the last week, an absolute date beyond it.
 */
export function formatDay(timestamp: number, now: number, locale: string): string {
  // The timestamp names a calendar date (UTC midnight); `now` is a moment in the
  // viewer's local day. Compare both as UTC midnights of their calendar dates, and
  // format the absolute date in UTC, so neither the time of day nor the timezone
  // can shift the label by a day.
  const days = Math.round((timestamp - calendarDay(now)) / DAY_MS)
  return Math.abs(days) >= 7 ? formatDayDate(timestamp, now, locale) : relativeFormat(locale).format(days, 'day')
}

/** A date-only value as a date, never "yesterday": "Jul 11", the year only when it is not this one. */
export function formatDayDate(timestamp: number, now: number, locale: string): string {
  return shortDate(timestamp, now, locale, 'utc')
}

/** A moment's day in the reader's zone, always with the year: "Dec 7, 2026". Unlike `formatDate`, not UTC. */
export function formatLocalDate(timestamp: number, locale: string): string {
  return localDateFormat(locale).format(timestamp)
}

/** A moment's date in the reader's own zone, unlike `formatDate`: the year only when it is not this one. */
export function formatMomentDate(timestamp: number, now: number, locale: string): string {
  return shortDate(timestamp, now, locale, 'local')
}

/**
 * A full timestamp: "just now", truncated minutes and hours, calendar days up to a week, then a date.
 * Date-only values use `formatDay`, whose units never go below a day.
 */
export function formatUploadedAt(timestamp: number, now: number, locale: Locale): string {
  const age = Math.max(0, now - timestamp)

  if (isDatedMoment(timestamp, now)) {
    return formatMomentDate(timestamp, now, locale)
  }

  const rtf = relativeFormat(locale)
  const MINUTE = 60_000
  const HOUR = 3_600_000
  if (age < MINUTE) return m.time_justNow({}, { locale })
  if (age < HOUR) return rtf.format(-Math.trunc(age / MINUTE), 'minute')
  if (age < DAY_MS) return rtf.format(-Math.trunc(age / HOUR), 'hour')
  return rtf.format(-calendarDaysAgo(timestamp, now), 'day')
}

/**
 * Whether {@link formatUploadedAt} will render this moment as a date rather than as "N days ago".
 *
 * Exported because a sentence that embeds the result has to agree with it: "Updated 3 days ago"
 * takes no preposition and "Updated on 3 Aug 2026" does, and German makes the same split with
 * "vor" against "am". A caller picking its wording off its own copy of the boundary would drift
 * from the formatter the first time either moved.
 */
export function isDatedMoment(timestamp: number, now: number): boolean {
  return calendarDaysAgo(timestamp, now) >= 7
}

// The one year rule: "May 14", but "Dec 3, 2025". A date-only value reads in UTC, a moment locally.
function shortDate(timestamp: number, now: number, locale: string, zone: 'local' | 'utc'): string {
  const at = new Date(timestamp)
  const thisYear = (zone === 'utc' ? at.getUTCFullYear() : at.getFullYear()) === new Date(now).getFullYear()
  if (zone === 'utc') {
    return (thisYear ? utcThisYearFormat : utcDateFormat)(locale).format(timestamp)
  }
  return (thisYear ? localThisYearFormat : localDateFormat)(locale).format(timestamp)
}

const calendarDaysAgo = (timestamp: number, now: number): number =>
  Math.max(0, (calendarDay(now) - calendarDay(timestamp)) / DAY_MS)

/**
 * A local calendar date as `yyyy-mm-dd`: the wire format of the app's pg `date` columns, and what a
 * native `<input type="date">` reads and writes.
 *
 * Spelled out rather than taken off `new Intl.DateTimeFormat('en-CA')`, whose short pattern happens
 * to be ISO today. ECMA-402 guarantees the API, never the pattern a locale resolves to, and this
 * value is compared for equality and written to the database rather than read by a person, so a CLDR
 * revision would break it silently. `toISOString().slice(0, 10)` is not the fix either: it converts
 * to UTC first, so a climber logging shortly after midnight in Berlin gets yesterday's date and one
 * logging at 20:00 in Denver gets tomorrow's.
 */
export function localIsoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
