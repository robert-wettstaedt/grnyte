import { createContext, use } from 'react'
import type { useEditForm } from '../../forms/edit/state/useEditForm'
import type { EditState } from '../../forms/row/useEditable'
import type { EditedRoute } from './device/editedRoute'
import type { RouteValues } from './device/values'

type RouteForm = ReturnType<typeof useEditForm<RouteValues>> & {
  /** The route as the form opened with it. Not there yet, or missing, while `state` is not `ready`. */
  row: EditedRoute | null | undefined
  state: EditState
}
export const RouteContext = createContext<null | RouteForm>(null)

/** What the pages of the form share. */
export function useRouteForm() {
  const form = use(RouteContext)
  if (form == null) throw new Error('a page of the route form is shown outside it')
  return form
}
