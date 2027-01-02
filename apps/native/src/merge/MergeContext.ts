import type { MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'
import { createContext, useContext } from 'react'
import type { Refusal } from '../auth/api'
import type { Gone } from './data/preview'
import type { Choice } from './data/save'
import type { Side } from './data/side'

export interface Pair {
  source: Side
  survivor: Side
}

interface Merging {
  busy: boolean
  cancel: () => void
  choose: (field: string, side: Choice) => void
  /** Only the fields where both hold another value. */
  chosen: Record<string, Choice>
  /** Without the source there is no form, without the survivor another one has to be picked. */
  gone: (side: Gone) => void
  kind: MergeKind
  /** Merges, with the fingerprint of the lines that were counted. */
  merge: (topoLines: string) => void
  /** Both as they were read when the survivor was picked. */
  pair?: Pair
  /** The form's first page, by the id it was opened with: the row's other id would open a second form. */
  path: `/${MergeKind}/${string}/merge`
  /** Starts the choices anew and answers the fields to choose in. */
  pick: (pair: Pair) => string[]
  refusal?: Refusal
  /** The one that goes, as it was when the form opened. */
  source: Side
}

export const MergeContext = createContext<Merging | null>(null)

/** The merge that the form's pages share. */
export function useMerging(): Merging {
  const merging = useContext(MergeContext)
  if (merging == null) throw new Error('not in a merge')
  return merging
}
