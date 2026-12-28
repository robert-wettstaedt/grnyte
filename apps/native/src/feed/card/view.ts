import { eventCard } from '@grnyte/shared/entities/feed/event/card/card'
import { joinBars } from '@grnyte/shared/entities/feed/event/card/joinBars'
import type { EventGroup } from '@grnyte/shared/entities/feed/event/grouping'
import type { CardEntity } from '@grnyte/shared/entities/feed/event/item'
import { changedIn } from '../change/changed'
import type { ViewOf } from '../rows/entity'

/** The entry of a group of events, with all of its rows, each with one set of reactions. How many of them show at first is
 *  up to the entry. */
export const viewOf = <E extends CardEntity>(group: EventGroup<E>, readerId: number | undefined): ViewOf<E> => ({
  ...joinBars(eventCard(group, readerId, undefined, 'mixed', Infinity), group, readerId),
  changed: changedIn(group),
})
