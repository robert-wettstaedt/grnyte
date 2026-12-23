import type { MarkdownReferencesIds } from '@grnyte/shared/markdown/remark-references'
import { useQuery, useStatus } from '@powersync/react'
import { useContext } from 'react'
import { SignedInContext } from '../../sync/collections'
import { MarkdownText } from '../text/MarkdownText'
import type { Grades } from './grades'
import { answerOf, nameReferences, NAMES_SQL, namesParameters, TYPES, type Answers, type NameRow } from './references'

interface Props {
  grades: Grades
  ids: MarkdownReferencesIds
  markdown: string
  preview?: boolean
}

/** A text that names areas, blocks, routes or users, with their names from the device. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are references.test.ts
export function NamedMarkdown({ grades, ids, markdown, preview }: Props) {
  const status = useStatus()
  const openedAt = useContext(SignedInContext)?.openedAt ?? Infinity
  const answers = Object.fromEntries(TYPES.map((type) => [type, answerOf(status, type, openedAt)])) as Answers
  const { data, error, fetchReason, isLoading } = useQuery<NameRow>(NAMES_SQL, namesParameters(ids, answers))
  // Until the new parameters' first result, the rows are the previous read's.
  const reading = isLoading || fetchReason === 'settings-changed'
  const read = reading ? 'arriving' : error == null ? undefined : 'unanswered'
  const shown = read == null ? answers : (Object.fromEntries(TYPES.map((type) => [type, read])) as Answers)
  return <MarkdownText grades={grades} markdown={nameReferences(markdown, ids, data, shown)} preview={preview} />
}
