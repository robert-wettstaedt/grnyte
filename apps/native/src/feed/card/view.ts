import { eventCard, type EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import type { EventGroup } from '@grnyte/shared/entities/feed/event/grouping'
import type { CardEntity } from '@grnyte/shared/entities/feed/event/item'

/** The entry of a group of events, with all of its rows: how many of them show at first is up to the entry. */
export const viewOf = <E extends CardEntity>(group: EventGroup<E>, readerId: number | undefined): EventCardView<E> =>
  eventCard(group, readerId, undefined, 'mixed', Infinity)
