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
import { answerOf } from '../../sync/read/answer'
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

/** What a missing row of each type means. */
export const answersOf = (status: Parameters<typeof answerOf>[0], openedAt: number) =>
  Object.fromEntries(TYPES.map((type) => [type, answerOf(status, [STREAMS[type]], openedAt)])) as Answers

/** Most texts name nothing: no query needs to run for them. */
export const namesNothing = (ids: MarkdownReferencesIds) => TYPES.every((type) => ids[type].length === 0)

/** The name of each target, or that it is missing. None for one still on its way. */
export function referencesOf(
  ids: MarkdownReferencesIds,
  rows: readonly NameRow[],
  answers: Answers,
): MarkdownReference[] {
  const found = rows.map((row) => ({ id: row.id, name: displayName(row.name, row.position), type: row.type }))
  const missing = TYPES.flatMap((type) =>
    unresolvedReferences(
      type,
      ids[type],
      found.filter((ref) => ref.type === type),
      answers[type],
    ),
  )
  return [...found, ...missing]
}

/** Markdown with each reference named, or marked missing. One still on its way is marked for a placeholder. */
export const nameReferences = (markdown: string, references: readonly MarkdownReference[]): string =>
  enrichMarkdownWithReferences(markdown, references).replace(
    new RegExp(referenceRegex, 'gi'),
    (token) => `${token.slice(0, -1)}:${encodeReferencePayload(REFERENCE_ARRIVING)}!`,
  )
