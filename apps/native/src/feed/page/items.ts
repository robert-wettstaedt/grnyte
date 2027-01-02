import { calendarDay } from '@grnyte/shared/i18n/relativeTime'
import { dayAgo } from '../../i18n/ago'
import type { FeedState } from '../data/feed'
import type { useOlder } from '../data/older/useOlder'

/** What the list needs to know of a view: an entry of the feed or a notification. */
export interface Dated {
  /** Epoch ms. */
  createdAt: number
  id: number | string
}

export type Item<View extends Dated> = { day: number; key: string } | { key: string; view: View }

/** The list's lines: a heading above the first entry of each day. */
export function listItems<View extends Dated>(views: readonly View[]): Item<View>[] {
  const days = views.map(({ createdAt }) => calendarDay(createdAt))
  return views.flatMap((view, index): Item<View>[] => {
    const day = days[index]
    const entry = { key: String(view.id), view }
    return days[index - 1] === day ? [entry] : [{ day, key: String(day) }, entry]
  })
}

/** Never later than today: `now` is up to a minute old. */
export const headingOf = (day: number, now: number) => dayName(Math.min(day, calendarDay(now)), now)

/** A day in words, as a heading starts. */
export const dayName = (day: number, now: number) => dayAgo(day, now).replace(/^./, (first) => first.toUpperCase())

/** The server's part of the list. */
type Older = Pick<ReturnType<typeof useOlder>, 'asked' | 'more' | 'offline' | 'problem' | 'reading'>

/** What stands below the last entry: a way to more, or why there is none. */
// fallow-ignore-next-line complexity -- CRAP only: items.test.ts reads each end
export function endOf({
  cut,
  failed,
  hasMore,
  older,
  state,
}: {
  cut: boolean
  failed: boolean
  hasMore: boolean
  older: Older
  state: FeedState
}) {
  if (state !== 'shown') return undefined
  if (failed) return 'failed'
  // Until the server is asked, the device's pages come first, and a list it holds whole ends there.
  if (!older.asked && hasMore) return 'older'
  if (!older.asked && !cut) return undefined
  if (older.reading) return 'reading'
  if (!older.more) return undefined
  if (older.offline || older.problem === 'offline') return 'offline'
  return older.problem === 'failed' ? 'failed' : 'older'
}
