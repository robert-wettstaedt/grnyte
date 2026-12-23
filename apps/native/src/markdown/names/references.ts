import {
  encodeReferencePayload,
  enrichMarkdownWithReferences,
  REFERENCE_ARRIVING,
  referenceRegex,
  type MarkdownReference,
  type MarkdownReferencesIds,
  type ReferenceType,
} from '@grnyte/shared/markdown/remark-references'
import { unresolvedReferences, type ReadAnswer } from '@grnyte/shared/markdown/unresolved'
import type { SyncStatus } from '@powersync/common'
import { displayName } from '../../sync/refusal'

export type Answers = Record<ReferenceType, ReadAnswer>
export type NameRow = { id: number; name: null | string; position: null | number; type: ReferenceType }

const STREAMS: Record<ReferenceType, string> = { areas: 'map', blocks: 'map', routes: 'guidebook', users: 'members' }
export const TYPES = Object.keys(STREAMS) as ReferenceType[]

const named = (table: ReferenceType, parameter: number, name = 'name', position = 'null') =>
  `select '${table}' as type, nid as id, ${name} as name, ${position} as position from ${table}
    where nid in (select value from json_each(?${parameter}))`

/** The rows a text names. The answers are a parameter only so that a new one reads again: the rows a watch holds at
 *  the moment a stream reports synced are still the older ones. */
export const NAMES_SQL = [
  named('areas', 1),
  named('blocks', 2, 'name', '"order"'),
  named('routes', 3),
  `${named('users', 4, 'username')} and ?5 is not null`,
].join(' union all ')

export const namesParameters = (ids: MarkdownReferencesIds, answers: Answers): string[] => [
  ...[ids.areas, ids.blocks, ids.routes, ids.users].map((list) => JSON.stringify(list)),
  JSON.stringify(answers),
]

/**
 * What a missing row of this type means: deleted once its stream has synced since the database opened, or offline if
 * it ever did. shortcut: back online after an offline start, a missing name shows a placeholder until the first sync ends.
 */
export function answerOf(
  status: Pick<SyncStatus, 'connected' | 'downloadError' | 'forStream'>,
  type: ReferenceType,
  openedAt: number,
): ReadAnswer {
  const stream = status.forStream({ name: STREAMS[type], parameters: null })?.subscription
  if (stream?.lastSyncedAt != null && stream.lastSyncedAt.getTime() >= openedAt) return 'answered'
  // Offline is a failed attempt, not a missing connection: the first one has not ended yet right after the start.
  if (status.connected || status.downloadError == null) return 'arriving'
  return stream?.hasSynced ? 'answered' : 'unanswered'
}

/** The text with each reference named, or marked missing. One still on its way is marked for a placeholder. */
export function nameReferences(
  markdown: string,
  ids: MarkdownReferencesIds,
  rows: readonly NameRow[],
  answers: Answers,
): string {
  const found: MarkdownReference[] = rows.map((row) => ({
    id: row.id,
    name: displayName(row.name, row.position),
    type: row.type,
  }))
  const missing = TYPES.flatMap((type) =>
    unresolvedReferences(
      type,
      ids[type],
      found.filter((ref) => ref.type === type),
      answers[type],
    ),
  )
  return enrichMarkdownWithReferences(markdown, [...found, ...missing]).replace(
    new RegExp(referenceRegex, 'gi'),
    (token) => `${token.slice(0, -1)}:${encodeReferencePayload(REFERENCE_ARRIVING)}!`,
  )
}
