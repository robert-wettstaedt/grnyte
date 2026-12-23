import { createContext, useContext, useState, type ReactNode } from 'react'
import type { LayerView } from './entries'

interface MapLayersState {
  /** Keys of the layers switched off. */
  hidden: ReadonlySet<string>
  setView: (view: LayerView) => void
  toggle: (key: string) => void
  /** Where the map was when the layers sheet opened: a row must not change sections while the sheet is open. */
  view?: LayerView
}

export const toggled = (hidden: ReadonlySet<string>, key: string): ReadonlySet<string> =>
  new Set(hidden.has(key) ? [...hidden].filter((other) => other !== key) : [...hidden, key])

const Context = createContext<MapLayersState | null>(null)

/** Shared by the map and the layers sheet, which is a route of its own. Holds until the app closes or the account
 *  changes, as on the web. */
export function MapLayersProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const [view, setView] = useState<LayerView>()
  const toggle = (key: string) => setHidden((now) => toggled(now, key))
  return <Context value={{ hidden, setView, toggle, view }}>{children}</Context>
}

export function useMapLayers(): MapLayersState {
  const state = useContext(Context)
  if (state == null) throw new Error('no map layers here')
  return state
}
