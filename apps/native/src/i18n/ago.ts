import { formatUploadedAt } from '@grnyte/shared/i18n/relativeTime'
import { useEffect, useState } from 'react'
import { m } from '../paraglide/messages'
import { getLocale } from '../paraglide/runtime'

/** A moment as "3 hours ago" in the app's language, a date after a week. Redrawn every minute. */
export function useTimeAgo(timestamp: number): string {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(clock)
  }, [])
  return formatUploadedAt(timestamp, now, getLocale(), m.time_justNow())
}
