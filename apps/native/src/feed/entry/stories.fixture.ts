import { eventCard } from '@grnyte/shared/entities/feed/event/card/card'
import { event } from '@grnyte/shared/entities/feed/event/event.harness'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import type { EventListItem } from '@grnyte/shared/entities/feed/event/item'

export const NOW = Date.UTC(2026, 11, 24, 15)
export const READER = 9

/** The card of one event or of several that belong together, two hours old and by Jonas unless they say otherwise. */
export const cardOf = (...events: Partial<EventListItem>[]) =>
  eventCard(
    groupEvents(
      events.map((each, id) =>
        event({ actor: { id: 1, name: 'Jonas' }, createdAt: NOW - 2 * 3_600_000 - id * 60_000, id, ...each }),
      ),
    )[0],
    READER,
  )
