import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import { cardsOf, type WindowRow } from '@grnyte/shared/entities/feed/event/read/window'
import { usePowerSync, useQuery, useStatus } from '@powersync/react'
import { useEffect, useMemo, useState } from 'react'
import { useReader } from '../../account/useReader'
import { comparing } from '../../map/rows'
import { useOwnName } from '../../shell/ownName'
import { useSignedIn } from '../../sync/collections'
import { answerOf } from '../../sync/read/answer'
import { useRead } from '../../sync/read/useRead'
import { viewOf } from '../card/view'
import type { FeedEntity } from '../rows/entity'
import { toEvent } from './event'
import {
  arrivalsParameters,
  arrived,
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
import { markFeedSeen } from './save'
import { useWishes } from './useWishes'
import { withWishes } from './wishes'

interface Region {
  name: string
  nid: number
}
const REGIONS = comparing<Region>('nid', 'name')

/** The feed, live from the device. `inFront`: whether the reader sees it, as a tab can be mounted unseen. `away`: whether
 *  they have scrolled down. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function useFeed({ away, inFront }: { away: boolean; inFront: boolean }) {
  const db = usePowerSync()
  const status = useStatus()
  const { account, openedAt } = useSignedIn()
  const { id: readerId } = useReader()
  const ownName = useOwnName() ?? ''
  const regions = useQuery<Region>('select nid, name from regions', [], { rowComparator: REGIONS }).data
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [mark, setMark] = useState<Mark>()
  const [answeredLimit, setAnsweredLimit] = useState<number>()

  const answer = answerOf(status, FEED_STREAMS, openedAt)
  const read = useRead<WindowRow>(FEED_SQL, pageParameters(limit, mark), answer === 'answered', SAME_ROWS)
  const arrivals = useRead<WindowRow>(FEED_SQL, arrivalsParameters(mark), true, SAME_ROWS)
  // By name: from `read.retry()` the compiler takes the whole of `read`, which is new each time.
  const { retry: readAgain } = read
  const { retry: readArrivalsAgain } = arrivals
  const news = arrived(arrivals, mark)
  const page = pageOf(read, limit, answeredLimit)
  const { react, wishes } = useWishes(read)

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

  const membersSynced = answerOf(status, ['members'], openedAt) === 'answered'
  // By hand, as the compiler does not hold them: measured on a phone, each write of a sync drew the whole list again.
  const views = useMemo((): EventCardView<FeedEntity>[] => {
    const context = { membersSynced, regions: new Map(regions.map(({ name, nid }) => [nid, name])) }
    return groupEvents(cardsOf(read.data).map((card) => toEvent(card, context))).map((group) => viewOf(group, readerId))
  }, [membersSynced, read.data, readerId, regions])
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
    /** One page at a time, and nothing at the end. */
    loadOlder: () => {
      if (answeredLimit === limit && page.hasMore) setLimit(limit + PAGE_SIZE)
    },
    /** How many events arrived since the reader caught up, up to a page of them. */
    newCount: news.length,
    /** Holds `emoji` from now on for what the event's row is about, or none. */
    react: (eventId: number, emoji: string | undefined) => {
      const row = views.flatMap(({ rows }) => rows).find(({ bar }) => bar?.eventId === eventId)
      return react(eventId, emoji, row?.bar?.alsoOn)
    },
    retry: () => {
      readAgain()
      readArrivalsAgain()
    },
    state: feedState(read, answer),
    views: drawn,
  }
}
