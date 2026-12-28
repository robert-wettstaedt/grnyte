import type { MarkdownReference, MarkdownReferencesIds } from '@grnyte/shared/markdown/remark-references'
import { useQuery, useStatus } from '@powersync/react'
import { useContext, type ReactNode } from 'react'
import { SignedInContext } from '../../sync/collections'
import { answersOf, NAMES_SQL, namesParameters, referencesOf, TYPES, type Answers, type NameRow } from './references'

interface Props {
  children: (references: MarkdownReference[]) => ReactNode
  ids: MarkdownReferencesIds
}

/** Reads the names of the areas, blocks, routes and users a text names from the device. Not for one that names nothing. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are references.test.ts
export function WithReferences({ children, ids }: Props) {
  const status = useStatus()
  const openedAt = useContext(SignedInContext)?.openedAt ?? Infinity
  const answers = answersOf(status, openedAt)
  const { data, error, fetchReason, isLoading } = useQuery<NameRow>(NAMES_SQL, namesParameters(ids, answers))
  // Until the new parameters' first result, the rows are the previous read's.
  const reading = isLoading || fetchReason === 'settings-changed'
  const read = reading ? 'arriving' : error == null ? undefined : 'unanswered'
  const shown = read == null ? answers : (Object.fromEntries(TYPES.map((type) => [type, read])) as Answers)
  return children(referencesOf(ids, data, shown))
}
