import { createContext, use } from 'react'
import type { useQueuedSave } from '../../forms/actions/useQueuedSave'
import type { AscentRoute } from './device/ascentRoute'
import type { AscentValues } from './device/logAscent'

type AscentForm = ReturnType<typeof useQueuedSave> & {
  onChange: (change: Partial<AscentValues>) => void
  /** As `useAscentRoute` answers it. */
  route: AscentRoute | null | undefined
  /** The day the form opened, `YYYY-MM-DD`. */
  today: string
  values: AscentValues
}
export const AscentContext = createContext<AscentForm | null>(null)

/** What the pages of the form share. */
export function useAscentForm() {
  const form = use(AscentContext)
  if (form == null) throw new Error('a page of the ascent form is shown outside it')
  return form
}
