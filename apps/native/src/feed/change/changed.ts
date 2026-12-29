import { groupEntities } from '@grnyte/shared/entities/feed/event/card/card'
import { headlineEntityName } from '@grnyte/shared/entities/feed/event/card/cardView'
import { eventLines, type CardLine } from '@grnyte/shared/entities/feed/event/card/line'
import { verbEntry } from '@grnyte/shared/entities/feed/event/card/verbs'
import { changeViews, type ChangeTopo } from '@grnyte/shared/entities/feed/event/change/change'
import { eventEntityKey, lineRef, rowRef } from '@grnyte/shared/entities/feed/event/entity'
import type { EventGroup } from '@grnyte/shared/entities/feed/event/grouping'
import type { CardEntity } from '@grnyte/shared/entities/feed/event/item'
import { m } from '../../paraglide/messages'

/** What edits changed on one area, block, route, ascent or member, the newest first. */
export interface Changed {
  key: string
  /** One per change, for `changeOf`. */
  lines: CardLine[]
  /** None once it was deleted, unless a rename wrote it down. */
  name: string | undefined
}

/** The changes an entry can list, by what they were made on. An import stands for too many to list. */
export function changedIn<E extends CardEntity>(group: EventGroup<E>): Changed[] {
  if (group.kind === 'batch') return []
  const entities = groupEntities(group)
  const places = new Map<string, CardLine[]>()
  for (const line of group.events.flatMap(eventLines)) {
    if (verbEntry(line)?.field == null) continue
    const key = eventEntityKey(placeOf(line))
    places.set(key, [...(places.get(key) ?? []), line])
  }
  return [...places].map(([key, lines]) => ({
    key,
    lines,
    name:
      // A member's change keeps the role where others keep the name.
      placeOf(lines[0]).type === 'user'
        ? entities.get(key)?.name || m.profile_unknown()
        : lines.map((line) => headlineEntityName(line, entities.get(key))).find((name) => name != null),
  }))
}

/** What a line changed. For the open list only: it compares two texts, too much for every entry of the feed. */
export const changeOf = (line: CardLine, topos?: ReadonlyMap<number, ChangeTopo>) => changeViews([line], { topos })[0]

/** A video is not a place: its line belongs to what it hangs on. */
const placeOf = (line: CardLine) => rowRef(line) ?? lineRef(line)
