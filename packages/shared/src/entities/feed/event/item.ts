import type { EventObjectType, EventVerb } from '#entities/feed/event/object'
import type { ReactionListItem } from '#entities/feed/reaction/chips'
import type { Accolade } from '#entities/logbook/ascent/accolade'

/**
 * What the grouping and the card read off an entity. Each app passes its own, wider type and gets it back: the
 * rules are generic over it, so neither app has to share its media, route or name types.
 */
export interface CardEntity {
  accolade?: Accolade
  /** The climber's own grade, not the community's. */
  ascentGradeFk?: number
  ascentRating?: number
  ascentType?: 'attempt' | 'flash' | 'redpoint' | 'repeat'
  /** When it was climbed, which is not when it was logged. */
  climbedAt?: number
  climberFk?: number
  climberName?: string
  files?: { bunnyStreamFk: null | string | undefined; id: number | string }[]
  geolocation?: { lat: number; long: number }
  humidity?: number
  name: string
  note?: string
  temperature?: number
}

/** Who acted. `id: null` once they deleted their account. */
export interface EventActor {
  id: null | number
  name: string
}

export interface EventChangeItem {
  columnName: string
  newValue: string | undefined
  /** Set only when one call moved several rows; null means the event's own object. */
  objectId: number | string | undefined
  objectType: EventObjectType | undefined
  oldValue: string | undefined
}

/**
 * One event, ready to render.
 *
 * The entity is `entity`, resolved here because the row already carries it: no `entityId`/
 * `entityType` to look up, and no separate hydration result to marry to it.
 */
export interface EventListItem<E extends CardEntity = CardEntity> {
  /** Who acted, to draw. */
  actor: EventActor
  /** Null once the actor deleted their account. */
  actorFk: null | number
  /** The bulk import this event came from, if any: a batch folds into one card. */
  batch: string | undefined
  /** Set on a batch's head only: how many events the batch holds. */
  batchSize: number | undefined
  changes: EventChangeItem[]
  /**
   * How many live comments hang under this event, replies included.
   *
   * The number, not the text: a thread is fetched when somebody opens it (`commentList`), so the
   * feed carries what the button has to say and nothing else.
   */
  commentCount: number
  createdAt: number
  /**
   * What the event is about, already resolved. From the server never a tombstone: a removed entity
   * soft-deletes and still answers with its own name. `undefined` means the object contributes no
   * entity (a file, which has no page), or, on a device, which holds no soft-deleted rows, that it was
   * deleted: the card draws that as a tombstone.
   */
  entity: E | undefined
  id: number
  /** Free-form string the writer attached: a role, an invited address, a topo change. */
  metadata: string | undefined
  objectId: number | string
  objectType: EventObjectType
  /**
   * The closest thing to "same place" the event knows, which is what a burst card groups on. Not
   * a stored column: it is read off the object's own foreign key, since a polymorphic ref cannot
   * be traversed, so it cannot disagree with the row it describes.
   */
  parent: undefined | { id: number | string; type: EventObjectType }
  /**
   * The parent, resolved, for the headline that names it: "Made 12 edits in Nordblock" names the
   * block, and none of those twelve events is about it. Read off the relation the row already
   * carried, so it costs no query. Thinner than {@link entity} on purpose, since nothing renders
   * it as a row; only the headline and the session summary read its name.
   *
   * Absent for a file, whose entity IS its parent's (the card keys that one under both).
   */
  parentEntity: E | undefined
  /**
   * Whether enough of the community turned up for the card to say so.
   *
   * Stored rather than counted here: reactions sync as related rows, so an event with 200 of them
   * would ship 200 rows to every reader only to answer this. The trigger already knows.
   */
  promoted: boolean
  /** The emoji sent on THIS event. A card shows one bar per event, not one per card. */
  reactions: ReactionListItem[]
  /** The region as a row, on a batch event only: an import names no smaller place. */
  region: E | undefined
  regionFk: number
  verb: EventVerb
}
