import { createContext, use } from 'react'
import type { useQueuedSave } from '../actions/useQueuedSave'
import type { FieldConflicts } from '../conflict/choices'
import type { EditState } from '../row/useEditable'
import type { Edited } from './edited'

type Edit = ReturnType<typeof useQueuedSave> & {
  conflicts: FieldConflicts<Edited>
  onChange: (change: Partial<Edited>) => void
  /** The values that the next save replaces. */
  seed: Edited
  state: EditState
  subtitle: string | undefined
  values: Edited
}
export const EditContext = createContext<Edit | null>(null)

/** What the pages of the form share. */
export function useEdit() {
  const edit = use(EditContext)
  if (edit == null) throw new Error('a page of an edit form is shown outside it')
  return edit
}
