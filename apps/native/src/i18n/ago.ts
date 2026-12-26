import { formatDay, formatDayDate, formatUploadedAt } from '@grnyte/shared/i18n/relativeTime'
import { useEffect, useState } from 'react'
import { m } from '../paraglide/messages'
import { getLocale } from '../paraglide/runtime'

/** A moment as "3 hours ago" in the app's language, a date after a week. Redrawn every minute. */
export const useTimeAgo = (timestamp: number): string => timeAgo(timestamp, useNow())

/** The same, counted from `now` (`useNow`), for the rows of a list. */
export const timeAgo = (timestamp: number, now: number) =>
  formatUploadedAt(timestamp, now, getLocale(), m.time_justNow())

/** The time, redrawn every minute: a list reads it once and hands it to its rows. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(clock)
  }, [])
  return now
}

/** A day as "Today", "2 days ago" or a date, counted from `now` (`useNow`). */
export const dayAgo = (day: number, now: number) => formatDay(day, now, getLocale())

/** A day always as a date, "Dec 20", the year only when it is not the one of `now`. */
export const dayDate = (day: number, now: number) => formatDayDate(day, now, getLocale())
