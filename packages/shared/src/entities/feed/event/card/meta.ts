import type { CardLine } from '#entities/feed/event/card/line'
import type { EventActor } from '#entities/feed/event/item'
import type { MessageKey } from '#i18n/message/key'
import { isDatedMoment } from '#i18n/relativeTime'

/**
 * The one line a detail page shows above its log: who last touched this record, and when.
 *
 * Pure, and separate from the component, because it is three-way and every branch is a claim
 * that has to be true. Saying "updated" about a record nobody has edited, or naming an actor
 * whose row has not synced yet, are both worse than saying less.
 */

export interface MetaLine {
  /** Whoever the line names. An empty name is an actor not known yet, which picks a key that does
   *  not name one. */
  actor: EventActor
  key: MessageKey
  /** Epoch millis. The caller formats it against its own clock and locale. */
  timestamp: number
}

/** What a detail page knows about its entity, apart from its log. */
export interface MetaSource {
  /** The entity's own creation stamp. Absent on rows written before the column existed. */
  createdAt: Date | undefined
  /** The entity's `createdBy`. Only ever read when the log is empty; its name is empty until
   *  `usersByIds` answers. */
  creator: EventActor
  /** The newest row in scope, or `undefined` when nothing has been logged about this entity. */
  latest: Pick<CardLine, 'actor' | 'createdAt' | 'verb'> | undefined
  /**
   * The clock. Injected rather than read here so this stays pure, and because the sentence has
   * to know which form the time will take: `formatUploadedAt` switches to a date after a week,
   * and a date needs the preposition a relative phrase does not.
   */
  now: number
}

/**
 * Split out rather than eight literals inline, so the three axes (what happened, is the actor
 * known, does the time read as a date) cannot pair up wrongly and a missing key is a compile
 * error rather than a sentence with the wrong preposition in it.
 */
const KEYS = {
  created: {
    dated: { known: 'events_metaCreatedOn', unknown: 'events_metaCreatedOnUnknown' },
    relative: { known: 'events_metaCreated', unknown: 'events_metaCreatedUnknown' },
  },
  updated: {
    dated: { known: 'events_metaUpdatedOn', unknown: 'events_metaUpdatedOnUnknown' },
    relative: { known: 'events_metaUpdated', unknown: 'events_metaUpdatedUnknown' },
  },
} as const satisfies Record<string, Record<string, Record<string, MessageKey>>>

export function metaLine({ createdAt, creator, latest, now }: MetaSource): MetaLine | undefined {
  if (latest != null) {
    // A create is the record appearing, not a change to it; every other verb in scope is a change.
    // The verb says so outright now, where the old shape had to read a column being absent.
    const created = latest.verb === 'create'
    return line(created, latest.actor, latest.createdAt, now)
  }

  // Nothing logged at all: an entity imported before the log existed, so its own columns are all
  // there is to read. Without a stamp there is no true line to write, so there is no line.
  if (createdAt == null) {
    return undefined
  }

  return line(true, creator, createdAt.getTime(), now)
}

const line = (created: boolean, actor: EventActor, timestamp: number, now: number): MetaLine => ({
  actor,
  key: KEYS[created ? 'created' : 'updated'][isDatedMoment(timestamp, now) ? 'dated' : 'relative'][
    actor.name === '' ? 'unknown' : 'known'
  ],
  timestamp,
})
