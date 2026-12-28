import { createContext, use } from 'react'
import type { useQueuedSave } from '../../forms/actions/useQueuedSave'
import type { FieldConflicts } from '../../forms/conflict/choices'
import type { AreaValues } from './device/saveArea'

type AreaForm = ReturnType<typeof useQueuedSave> & {
  conflicts: FieldConflicts<AreaValues>
  onChange: (change: Partial<AreaValues>) => void
  state: 'denied' | 'missing' | 'ready' | 'waiting'
  subtitle: string | undefined
  values: AreaValues
}
export const AreaContext = createContext<AreaForm | null>(null)

/** What the pages of the form share. */
export function useAreaForm() {
  const form = use(AreaContext)
  if (form == null) throw new Error('a page of the area form is shown outside it')
  return form
}
