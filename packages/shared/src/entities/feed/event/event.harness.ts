import type { CardEntity, EventListItem } from '#entities/feed/event/item'

/**
 * The event fixtures tests and stories build on.
 *
 * One builder rather than one per file. The row shape used to be copied into three test files and
 * a story module, so a field added to it had to be remembered four times and a drifted default
 * made two files disagree about what a plain row is.
 *
 * Not imported by the app.
 */
export function event<E extends CardEntity = CardEntity>(partial: Partial<EventListItem<E>>): EventListItem<E> {
  return {
    actor: { id: 1, name: 'ada' },
    actorFk: 1,
    batch: undefined,
    batchSize: undefined,
    changes: [],
    commentCount: 0,
    createdAt: 0,
    entity: undefined,
    id: 1,
    metadata: undefined,
    objectId: 1,
    objectType: 'route',
    parent: undefined,
    parentEntity: undefined,
    promoted: false,
    reactions: [],
    region: undefined,
    regionFk: 1,
    verb: 'update',
    ...partial,
  }
}
