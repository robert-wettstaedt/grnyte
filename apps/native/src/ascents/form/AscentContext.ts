import type { Href } from 'expo-router'
import { createContext, use } from 'react'
import type { useQueuedSave } from '../../forms/actions/useQueuedSave'
import type { FieldConflicts } from '../../forms/conflict/choices'
import type { Versions } from '../../forms/edit/state/taken'
import type { EditState } from '../../forms/row/useEditable'
import type { AscentRoute } from './device/ascentRoute'
import type { AscentEdit } from './device/editedAscent'
import type { AscentValues } from './device/logAscent'

/** What the pages need of the form, which logs an ascent or edits one. */
type AscentForm = ReturnType<typeof useQueuedSave> & {
  /** What its action is called. */
  action: string
  conflicts?: FieldConflicts<AscentEdit>
  /** What it says of a route or an ascent that is gone. */
  missing: string
  /** The page of the notes, by the id that the form was opened with: by another one it would open in a second form. */
  notesPage: Href
  onChange: (change: Partial<AscentValues>) => void
  /** Missing until it is read, and where it is not on the device. */
  route: AscentRoute | null | undefined
  /** The line above the fields: on conflicts, or why the write was refused. */
  subtitle?: string
  title: string
  /** The day the form opened, `YYYY-MM-DD`. */
  today: string
  versions?: Versions<AscentEdit>
} & ({ state: 'ready'; values: AscentValues } | { state: Exclude<EditState, 'ready'>; values?: undefined })
export const AscentContext = createContext<AscentForm | null>(null)

/** What the pages of the form share. */
export function useAscentForm() {
  const form = use(AscentContext)
  if (form == null) throw new Error('a page of the ascent form is shown outside it')
  return form
}
