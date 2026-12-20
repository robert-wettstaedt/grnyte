import type { EventRow } from '$lib/entities/feed/event/model/mapper'
import { cardRow, EVENT_CARD } from '@grnyte/shared/powersync/cardTree'

/** A row of `EVENT_WINDOW_SQL`: one card, or none, with the window's horizon. */
export interface WindowRow {
  card: null | string
  horizon_ms: null | number
  horizon_nid: null | number
}

type Cursor = { createdAt: number; id: number }

/** The cards of statement rows that may carry none. */
export function cardsOf(rows: readonly { card: null | string }[]): string[] {
  return rows.flatMap((row) => (row.card == null ? [] : [row.card]))
}

/** One card from `sql.ts`' event statements, as `listEvents` hands it to `toEvent`. */
export function toEventRow(card: string): EventRow {
  return cardRow(EVENT_CARD, JSON.parse(card)) as EventRow
}

/**
 * What the device answers of a feed list: the cards, and whether they are the server's whole answer. Rows at or above
 * the horizon are exact, so a list is whole once it holds `limit` of them, without a horizon, or when it starts
 * `after` a row at or above it.
 */
export function windowAnswer(
  rows: readonly WindowRow[],
  limit: number,
  after?: Cursor,
): { cards: string[]; complete: boolean } {
  const cards = cardsOf(rows)
  const { horizon_ms: ms, horizon_nid: nid } = rows[0] ?? { horizon_ms: null, horizon_nid: null }
  const held =
    after != null && ms != null && nid != null && (after.createdAt > ms || (after.createdAt === ms && after.id >= nid))
  return { cards, complete: cards.length >= limit || nid == null || held }
}

/** `EVENT_WINDOW_SQL`'s parameters for a feed filter: unset ones bind as null, which switches them off. */
export function windowParameters(filter: {
  after?: Cursor
  category?: string
  limit: number
  regionFk?: number
  upTo?: Cursor
}): (null | number | string)[] {
  const { after, category, regionFk, upTo } = filter
  return [regionFk, category, upTo?.createdAt, upTo?.id, after?.createdAt, after?.id, filter.limit].map(
    (value) => value ?? null,
  )
}
