import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { calendarDay } from '@grnyte/shared/i18n/relativeTime'
import { dayAgo } from '../../i18n/ago'
import type { FeedState } from '../data/feed'
import type { FeedEntity } from '../rows/entity'

export type Item =
  | { day: number; key: string }
  /** `last` of its day: a heading or the end follows. */
  | { key: string; last: boolean; view: EventCardView<FeedEntity> }

/** The list's lines: a heading above the first entry of each day. */
export function listItems(views: readonly EventCardView<FeedEntity>[]): Item[] {
  const days = views.map(({ createdAt }) => calendarDay(createdAt))
  return views.flatMap((view, index): Item[] => {
    const day = days[index]
    const entry = { key: view.id, last: days[index + 1] !== day, view }
    return days[index - 1] === day ? [entry] : [{ day, key: String(day) }, entry]
  })
}

/** Never later than today: `now` is up to a minute old. */
export const headingOf = (day: number, now: number) => dayName(Math.min(day, calendarDay(now)), now)

/** A day in words, as a heading starts. */
export const dayName = (day: number, now: number) => dayAgo(day, now).replace(/^./, (first) => first.toUpperCase())

/** What stands below the last entry: a way to more, or why there is none. */
export function endOf({
  cut,
  failed,
  hasMore,
  state,
}: {
  cut: boolean
  failed: boolean
  hasMore: boolean
  state: FeedState
}) {
  if (state !== 'shown') return undefined
  if (failed) return 'failed'
  if (hasMore) return 'older'
  return cut ? 'recentOnly' : undefined
}
