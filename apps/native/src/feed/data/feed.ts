import { cardsOf, windowAnswer, windowParameters, type WindowRow } from '@grnyte/shared/entities/feed/event/read/window'
import type { ReadAnswer } from '@grnyte/shared/markdown/unresolved'
import { missing, type Read } from '../../sync/read/missing'
import { isOlder, rowOf, type Place } from './older/place'

export { EVENT_WINDOW_SQL as FEED_SQL } from '@grnyte/shared/powersync/sql'

/** What an entry needs: the events, and everything one can be about. */
export const FEED_STREAMS = ['feed', 'map', 'guidebook', 'region_activity', 'media', 'members']
/** How many events one page adds, and the most that are counted as new. */
export const PAGE_SIZE = 50

/** A sync writes to these tables many times without changing an entry: the same rows draw nothing again. */
export const SAME_ROWS = {
  compareBy: ({ horizon_nid }: WindowRow) => String(horizon_nid),
  keyBy: ({ card }: WindowRow) => card ?? '',
}

/** The newest event the reader has caught up with. */
export type Mark = Place
type Rows = Read & { data: readonly WindowRow[] }

/** The events up to the mark, and what is newer. Apart, so that what arrives neither moves the list nor pushes old
 *  events off its end. */
export const pageParameters = (question: FeedQuestion, limit: number, mark: Mark | undefined) =>
  windowParameters({ ...question, limit, upTo: mark })
export const arrivalsParameters = (question: FeedQuestion, mark: Mark | undefined) =>
  windowParameters({ ...question, after: mark, limit: mark == null ? 0 : PAGE_SIZE })

/** What narrows the feed. The device's statement and the server's `listEvents` take the same. */
export type FeedQuestion = Pick<Parameters<typeof windowParameters>[0], 'category' | 'regionFk'>
export const EVERYTHING: FeedQuestion = {}

export type FeedState = 'empty' | 'shown' | Exclude<ReturnType<typeof missing>, 'gone'>

export interface Page {
  /** The list ends where the device's events do. There may be older ones on the server. */
  cut: boolean
  hasMore: boolean
}

export function feedState(page: Rows, answer: ReadAnswer): FeedState {
  if (cardsOf(page.data).length > 0) return 'shown'
  const why = missing({ ...page, offline: answer === 'unanswered', synced: answer === 'answered' })
  return why === 'gone' ? 'empty' : why
}

/** Where the list ends. `answeredLimit`: the last limit that was answered, whose rows are held until the next answer. */
export function pageOf(page: Rows, limit: number, answeredLimit: number | undefined): Page {
  if (!page.answered && answeredLimit !== limit) return { cut: false, hasMore: answeredLimit != null }
  const { cards, complete } = windowAnswer(page.data, limit)
  return { cut: !complete, hasMore: cards.length >= limit }
}

/** The cards newer than the mark. The rows of an older question are not: they may be in the list already. */
export const arrived = (arrivals: Rows, mark: Mark | undefined): string[] =>
  mark != null && arrivals.answered ? cardsOf(arrivals.data) : []

/** The mark once the reader has seen everything there is. Never an older one: until the list is read again, it ends at
 *  the mark before. */
export function newestOf(
  news: readonly string[],
  page: readonly WindowRow[],
  mark: Mark | undefined,
): Mark | undefined {
  const card = news[0] ?? cardsOf(page)[0]
  if (card == null) return mark
  const { createdAt, id } = rowOf(card)
  const newer = mark == null || isOlder(mark, { createdAt, id })
  return newer ? { createdAt, id } : mark
}

/** Whether what is newer counts as new from now on. Once everything has arrived and been read, or the events of that sync
 *  would, but at the latest when the reader is `away` from the top, where nothing may come in above. */
export const isFirstLook = ({
  answer,
  away,
  inFront,
  page,
}: {
  answer: ReadAnswer
  away: boolean
  inFront: boolean
  page: Rows
}) => inFront && cardsOf(page.data).length > 0 && (away || (answer === 'answered' && page.answered))

/** Whether a long sync brought so much that nothing up to the mark shows any more: the list would be empty beside its news. */
export const isOutrun = ({
  arrivals,
  inFront,
  mark,
  page,
}: {
  arrivals: Rows
  inFront: boolean
  mark: Mark | undefined
  page: Rows
}) => inFront && page.answered && cardsOf(page.data).length === 0 && arrived(arrivals, mark).length > 0
