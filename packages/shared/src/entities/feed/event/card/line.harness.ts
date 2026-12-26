import type { CardGroup } from '#entities/feed/event/card/cardView'
import type { CardLine } from '#entities/feed/event/card/line'
import { eventEntityKey, type EventEntityMap, type EventEntityRef } from '#entities/feed/event/entity'
import type { CardEntity } from '#entities/feed/event/item'
import { decodeMetadata } from '#entities/feed/event/metadata'

/**
 * The line fixtures the card's unit tests build on. They state a LINE rather than an event: that is what
 * `cardView` and the web's change lines decide from. Not imported by an app.
 */

let nextId = 1

/** The map a card reads entities out of: an absent key is gone, the same as an explicit `null`. */
export function entityMap<E extends CardEntity>(entries: [EventEntityRef, E | null][]): EventEntityMap<E> {
  return new Map(entries.map(([ref, entity]) => [eventEntityKey(ref), entity]))
}

/** The card those lines make, as `eventCard` would hand it over. */
export function group(rows: CardLine[], kind: CardGroup['kind'] = rows.length === 1 ? 'single' : 'entity'): CardGroup {
  return {
    actorFk: rows[0]?.actorFk ?? 1,
    createdAt: rows[0]?.createdAt ?? 0,
    id: 'fixture',
    kind,
    rows,
  }
}

/** One line, with every field defaulted so a caller states only what it is about. */
export function line(partial: Partial<CardLine> = {}): CardLine {
  return {
    actor: { id: 1, name: 'Ada Rossi' },
    actorFk: 1,
    cleared: false,
    columnName: undefined,
    createdAt: 0,
    decoded: decodeMetadata(partial.metadata),
    id: nextId++,
    metadata: undefined,
    newValue: undefined,
    // A NUMBER, as the mapper hands one over for five of the six object types. A string default
    // made every fixture satisfy a comparison production could never satisfy.
    objectId: 1,
    objectType: 'route',
    oldValue: undefined,
    parentId: undefined,
    parentType: undefined,
    regionFk: 1,
    value: undefined,
    verb: 'update',
    ...partial,
  }
}
