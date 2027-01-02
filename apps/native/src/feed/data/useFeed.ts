import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import { cardsOf, type WindowRow } from '@grnyte/shared/entities/feed/event/read/window'
import { usePowerSync, useStatus } from '@powersync/react'
import { useEffect, useMemo, useState } from 'react'
import { useReader } from '../../account/useReader'
import { useOwnName } from '../../shell/ownName'
import { useSignedIn } from '../../sync/collections'
import { answerOf } from '../../sync/read/answer'
import { useRead } from '../../sync/read/useRead'
import { viewOf } from '../card/view'
import { useEventContext } from '../context/useEventContext'
import type { FeedEntity } from '../rows/entity'
import { toEvent } from './event'
import {
  arrivalsParameters,
  arrived,
  EVERYTHING,
  FEED_SQL,
  FEED_STREAMS,
  feedState,
  isFirstLook,
  isOutrun,
  newestOf,
  PAGE_SIZE,
  pageOf,
  pageParameters,
  SAME_ROWS,
  type Mark,
} from './feed'
import { rowOf } from './older/place'
import { useOlder } from './older/useOlder'
import { markFeedSeen } from './save'
import { useWishes } from './wishes/useWishes'
import { withWishes } from './wishes/wishes'

/** The feed, live from the device, and below its last entry from the app server. `inFront`: whether the reader sees
 *  it, as a tab can be mounted unseen. `away`: whether they have scrolled down. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function useFeed({ away, inFront }: { away: boolean; inFront: boolean }) {
  const db = usePowerSync()
  const status = useStatus()
  const { account, openedAt } = useSignedIn()
  const { id: readerId } = useReader()
  const ownName = useOwnName() ?? ''
  const context = useEventContext()
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [mark, setMark] = useState<Mark>()
  const [answeredLimit, setAnsweredLimit] = useState<number>()

  const answer = answerOf(status, FEED_STREAMS, openedAt)
  const read = useRead<WindowRow>(FEED_SQL, pageParameters(EVERYTHING, limit, mark), answer === 'answered', SAME_ROWS)
  const arrivals = useRead<WindowRow>(FEED_SQL, arrivalsParameters(EVERYTHING, mark), true, SAME_ROWS)
  // By name: from `read.retry()` the compiler takes the whole of `read`, which is new each time.
  const { retry: readAgain } = read
  const { retry: readArrivalsAgain } = arrivals
  const news = arrived(arrivals, mark)
  const page = pageOf(read, limit, answeredLimit)
  // By hand, as the read below tells a changed list by the array.
  const device = useMemo(() => cardsOf(read.data).map(rowOf), [read.data])
  const older = useOlder(device, EVERYTHING)
  const { react, wishes } = useWishes(read, older)

  // Set while rendering, so that no frame shows the state before it.
  if (read.answered && answeredLimit !== limit) setAnsweredLimit(limit)
  const acknowledge = () => setMark(newestOf(news, read.data, mark))
  if (
    mark == null
      ? isFirstLook({ answer, away, inFront, page: read })
      : isOutrun({ arrivals, inFront, mark, page: read })
  )
    acknowledge()

  useEffect(() => {
    if (mark != null) void markFeedSeen(db, account, mark.createdAt)
  }, [account, db, mark])

  // By hand, as the compiler does not hold them: measured on a phone, each write of a sync drew the whole list again.
  const events = useMemo(
    () => [...device, ...older.rows].map(({ card }) => toEvent(card, context)),
    [context, device, older.rows],
  )
  const views = useMemo(
    (): EventCardView<FeedEntity>[] => groupEvents(events).map((group) => viewOf(group, readerId)),
    [events, readerId],
  )
  const drawn = useMemo(() => withWishes(views, wishes, ownName), [ownName, views, wishes])

  return {
    /** Takes what is new into the list, and counts it as seen. */
    acknowledge,
    /** The stored entries show, and newer ones may still be on their way. */
    arriving: answer === 'arriving',
    cut: page.cut,
    /** The last read failed, also while older entries show. `retry` reads again. */
    failed: read.failed || arrivals.failed,
    hasMore: page.hasMore,
    /** One page at a time, and nothing at the end. From the server once the device's entries end, and from then on. */
    // fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
    loadOlder: () => {
      if (older.asked || (page.cut && !page.hasMore)) older.loadMore()
      else if (answeredLimit === limit && page.hasMore) setLimit(limit + PAGE_SIZE)
    },
    /** How many events arrived since the reader caught up, up to a page of them. */
    newCount: news.length,
    /** The entries below the device's, from the server: whether it was asked, holds more, reads, and why it cannot. */
    older,
    /** Holds `emoji` from now on for what the event's row is about, or none. */
    react: (eventId: number, emoji: string | undefined) => {
      const row = views.flatMap(({ rows }) => rows).find(({ bar }) => bar?.eventId === eventId)
      const alsoOn = row?.bar?.alsoOn
      return react({
        alsoOn,
        emoji,
        eventId,
        held: [eventId, ...(alsoOn ?? [])].every((id) => device.some((held) => held.id === id)),
        // Each event's own: a row of several can hold a different one on each.
        shown: (id) =>
          wishes.has(id)
            ? wishes.get(id)?.emoji
            : events.find((event) => event.id === id)?.reactions.find(({ userFk }) => userFk === readerId)?.emoji,
      })
    },
    retry: () => {
      readAgain()
      readArrivalsAgain()
      // The device's reads are fine: the button stood at the end of the server's part.
      if (!read.failed && !arrivals.failed) older.loadMore()
    },
    state: feedState(read, answer),
    views: drawn,
  }
}
