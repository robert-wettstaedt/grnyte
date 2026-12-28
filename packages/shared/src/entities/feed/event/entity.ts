import type { CardLine } from '#entities/feed/event/card/line'
import { verbEntry } from '#entities/feed/event/card/verbs'
import type { CardEntity } from '#entities/feed/event/item'
import type { EventObjectType } from '#entities/feed/event/object'

/**
 * Which entities a card's lines point at. An event names its object polymorphically, so the refs are collected here
 * and matched to the entities by key.
 *
 * A ref's id is a STRING for every object type, where a line carries the number the mapper
 * handed over for five of the six. Everything that matches the two compares them as text.
 */

/**
 * The entities a set of lines names, keyed by {@link eventEntityKey}. A missing key and an
 * explicit `null` mean the same thing: the row is gone and the card draws a tombstone (not two
 * states, since an entity arrives nested with the row that names it).
 */
export type EventEntityMap<E extends CardEntity = CardEntity> = ReadonlyMap<string, E | null>

/** The polymorphic `(id, type)` pair a line points at. */
export interface EventEntityRef {
  id: string
  type: EventObjectType
}

/**
 * Which refs a window of lines points at, in each of the roles a card reads them in.
 *
 * One pass rather than three collectors, so every role answers the same question ("which ref, and
 * in what capacity") from the same declarations on a catalogue entry, and the list is walked and
 * deduped once per card rather than once per role.
 */
export interface EventRefs {
  /**
   * The place the whole window agrees on, when it has one. That is what a burst headline names;
   * a window spanning two parents has no such place and falls back to its first subject.
   */
  place: EventEntityRef | undefined
  /**
   * The entities a card renders as rows, which is not always what its lines point at.
   *
   * An upload points at a file, whose name is a cuid and whose only page is the media viewer, so
   * the row worth showing is the thing it was attached to, which is exactly what the row already
   * names as its parent. An entry declaring `row: 'none'` renders none at all: a removed member
   * is out of the region, so the row would be a dead end even when the person still hydrates.
   */
  rows: EventEntityRef[]
  /**
   * What the lines are about, each listed once.
   *
   * A row whose entry declares `names: 'stored'` contributes nothing: its `objectId` does not
   * point at what the card is about. An invitation points at the inviter, so fetching it put the
   * inviter's row under a headline naming the invitee.
   */
  subjects: EventEntityRef[]
}

/**
 * What a line names as its parent, or `undefined` when it names none. Centralised so the several
 * call sites that need this guard cannot disagree about what a half-filled pair means.
 */
export function catalogueParentRef(line: CardLine): EventEntityRef | undefined {
  return line.parentId == null || line.parentType == null
    ? undefined
    : { id: String(line.parentId), type: line.parentType }
}

/** Structurally typed rather than taking a whole ref: the events layer keys the same map from
 *  `(objectType, objectId)` pairs whose type it has not narrowed yet. */
export function eventEntityKey(ref: { id: string; type: string }): string {
  return `${ref.type}:${ref.id}`
}

export function eventRefs(rows: readonly CardLine[]): EventRefs {
  const subjects = new Map<string, EventEntityRef>()
  const rowRefs = new Map<string, EventEntityRef>()

  // An upload whose parent is itself on the card names no place of its own: a clip hangs off an
  // ascent that is one of the card's own subjects, so it agrees with the others about where this
  // happened rather than disagreeing. Without this a session on one route lost its name from the
  // sub line the moment somebody hung a video on one of the ascents.
  //
  // Only the entries that borrow their parent's row, and only when that parent is here. A
  // line ABOUT the place keeps its vote, or a burst holding an edit to the block its routes sit
  // under would end up with no place at all.
  const own = new Set(rows.map((line) => eventEntityKey(lineRef(line))))
  const placed = rows.filter((line) => {
    const parent = catalogueParentRef(line)
    return parent == null || verbEntry(line)?.names !== 'parent' || !own.has(eventEntityKey(parent))
  })

  // The first row's parent is the candidate; a later row disagreeing with it means the window
  // spans more than one place and there is none to name.
  let place = placed.length === 0 ? undefined : catalogueParentRef(placed[0])

  for (const line of placed) {
    const parent = catalogueParentRef(line)
    if (place != null && (parent?.id !== place.id || parent.type !== place.type)) {
      place = undefined
    }
  }

  for (const line of rows) {
    const entry = verbEntry(line)
    if (entry?.names !== 'stored') {
      add(subjects, subjectRef(line, entry?.key))
    }

    if (entry?.row !== 'none' && entry?.names !== 'stored') {
      add(rowRefs, rowRef(line))
    }
  }

  return { place, rows: [...rowRefs.values()], subjects: [...subjects.values()] }
}

/** The row a line belongs to. The entries that borrow the parent's name borrow its row for the same reason. */
export const rowRef = (line: CardLine): EventEntityRef | undefined =>
  verbEntry(line)?.names === 'parent' ? catalogueParentRef(line) : lineRef(line)

/**
 * What a line is ABOUT, as a ref.
 *
 * The one place the id becomes text. A line carries the number the mapper handed over for five of
 * the six object types and a ref is a string for all six, so every site that matched the two
 * open-coded the conversion and one of them forgot it, which cost every tombstone on a multi-row
 * card its own name.
 */
export function lineRef(line: CardLine): EventEntityRef {
  return { id: String(line.objectId), type: line.objectType }
}

/** Keyed insertion order, which is how each role stays newest-first with no duplicates. */
function add(refs: Map<string, EventEntityRef>, ref: EventEntityRef | undefined): void {
  if (ref != null) {
    refs.set(eventEntityKey(ref), ref)
  }
}

/** A reorder is about the area: its rows name each moved block, but the card has one subject. */
function subjectRef(line: CardLine, key: string | undefined): EventEntityRef | undefined {
  return key === 'events_blockUpdatedOrder' ? catalogueParentRef(line) : lineRef(line)
}
