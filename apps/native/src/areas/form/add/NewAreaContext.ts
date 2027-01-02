import type { Href } from 'expo-router'
import { createContext, use } from 'react'
import type { useNewForm } from '../../../forms/add/useNewForm'
import type { EditState } from '../../../forms/row/useEditable'
import type { NewArea } from './device/newArea'
import type { Region } from './device/regionChoice'

type NewAreaForm = ReturnType<typeof useNewForm<NewArea>> & {
  /** By the address that the form was opened with: by another one it would open in a second form. */
  descriptionPage: Href
  /** What it is added to, where the form names it: an area (with its region for a reader of several) or the one region. */
  place?: { kind: 'area' | 'region'; name: string; region?: string }
  /** The regions to choose from, where the form does not name the place itself. */
  regions?: readonly Region[]
  /** `sector`: the parent holds blocks. `noRegion`: the reader can add in none. */
  state: 'noRegion' | 'sector' | EditState
}
export const NewAreaContext = createContext<NewAreaForm | null>(null)

export function useNewArea() {
  const form = use(NewAreaContext)
  if (form == null) throw new Error('a page of the form that adds an area is shown outside it')
  return form
}
