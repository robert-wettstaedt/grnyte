import type { EventRow } from '$lib/entities/feed/event/model/mapper'
import { cardRow, EVENT_CARD } from '@grnyte/shared/powersync/cardTree'

/** One card from `sql.ts`' event statements, as `listEvents` hands it to `toEvent`. */
export function toEventRow(card: string): EventRow {
  return cardRow(EVENT_CARD, JSON.parse(card)) as EventRow
}
