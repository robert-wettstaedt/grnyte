import { createContext, use } from 'react'
import type { EditState } from '../row/useEditable'
import type { Edited } from './edited'
import type { useEditForm } from './state/useEditForm'

type Edit = ReturnType<typeof useEditForm<Edited>> & { state: EditState }
export const EditContext = createContext<Edit | null>(null)

/** What the pages of the form share. */
export function useEdit() {
  const edit = use(EditContext)
  if (edit == null) throw new Error('a page of an edit form is shown outside it')
  return edit
}
