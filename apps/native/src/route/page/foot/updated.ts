import { metaLine, type MetaLine } from '@grnyte/shared/entities/feed/event/card/meta'
import { ms } from '@grnyte/shared/powersync/rows'
import { toEvent } from '../../../feed/data/event'
import { personName } from '../../../feed/data/person'
import { timeAgo } from '../../../i18n/ago'
import { messageByKey } from '../../../i18n/byKey'
import type { Subject } from './references'

export interface CreatedRow {
  created_at: null | string
  created_by: null | number
  username: null | string
}

/** Who created a route or an area, and when: for one without any event. */
export const createdSql = (table: Subject['type']) => `select r.created_at, r.created_by,
    (select u.username from users u where u.nid = r.created_by) as username
  from ${table} r where r.nid = ?`

interface Source {
  /** Its newest event. */
  card: null | string | undefined
  created: CreatedRow | null | undefined
  /** Everyone the device may hold has arrived. */
  membersSynced: boolean
  now: number
}

/** Who last changed a route or an area and when, or nothing where neither its events nor its own row tell. */
export function updatedOf({ card, created, membersSynced, now }: Source): MetaLine | undefined {
  const createdAt = ms(created?.created_at)
  const creatorId = created?.created_by ?? null
  return metaLine({
    createdAt: createdAt == null ? undefined : new Date(createdAt),
    creator: { id: creatorId, name: personName(creatorId, created?.username, membersSynced) },
    latest: card == null ? undefined : toEvent(card, { membersSynced, regions: new Map() }),
    now,
  })
}

export const updatedText = ({ actor, key, timestamp }: MetaLine, now: number) =>
  messageByKey(key, { actor: actor.name, time: timeAgo(timestamp, now) })
