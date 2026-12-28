import { perLocale } from '@grnyte/shared/i18n/perLocale'
import { formatDay, formatDayDate, formatUploadedAt } from '@grnyte/shared/i18n/relativeTime'
import { useEffect, useState } from 'react'
import { m } from '../paraglide/messages'
import { getLocale } from '../paraglide/runtime'

/** A moment as "3 hours ago" in the app's language, a date after a week. Redrawn every minute. */
export const useTimeAgo = (timestamp: number): string => timeAgo(timestamp, useNow())

/** The same, counted from `now` (`useNow`), for the rows of a list. The number stays with its unit on one line. */
export const timeAgo = (timestamp: number, now: number) =>
  // Not every space: the whole time in one piece would break inside a word at the largest text.
  formatUploadedAt(timestamp, now, getLocale(), m.time_justNow()).replace(/(\d) /, '$1\u00a0')

/** The time, redrawn every minute: a list reads it once and hands it to its rows. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const ticking = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(ticking)
  }, [])
  return now
}

const clock = perLocale((locale) => new Intl.DateTimeFormat(locale, { timeStyle: 'short' }))
/** The time of day, "2:05 PM" or "14:05", below a heading that names the day. */
export const timeOfDay = (timestamp: number) => clock(getLocale()).format(timestamp)

/** A day as "Today", "2 days ago" or a date, counted from `now` (`useNow`). */
export const dayAgo = (day: number, now: number) => formatDay(day, now, getLocale())

/** A day always as a date, "Dec 20", the year only when it is not the one of `now`. */
export const dayDate = (day: number, now: number) => formatDayDate(day, now, getLocale())
