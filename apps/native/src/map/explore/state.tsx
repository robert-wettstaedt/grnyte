import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { createContext, useContext, useState, type ReactNode } from 'react'

export const NO_FILTER: ParsedRouteFilter = { ascentStatus: undefined, favoritesOnly: false, filter: {} }

interface ExploreState {
  filter: ParsedRouteFilter
  search: string
  setFilter: (filter: ParsedRouteFilter) => void
  setSearch: (search: string) => void
}

const Context = createContext<ExploreState | null>(null)

/** What narrows the map, shared by it and the filter sheet, a route of its own. Holds until the app closes or the
 *  account changes. */
export function ExploreProvider({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState(NO_FILTER)
  const [search, setSearch] = useState('')
  return <Context value={{ filter, search, setFilter, setSearch }}>{children}</Context>
}

export function useExplore(): ExploreState {
  const state = useContext(Context)
  if (state == null) throw new Error('no explore state here')
  return state
}
