import type { MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'
import { useNavigationContainerRef } from 'expo-router'
import { useRef } from 'react'
import { topOfTab } from '../accessory/topOfTab'
import { markerKey } from '../map/markers/places/places'
import { usePlacesOpen, useShowOnMap } from '../map/place/places'
import { onTab, openPage } from '../pages/onTab'
import { landOn } from './data/land'
import type { Pair } from './MergeContext'

/** Puts the survivor wherever the source stood. `land` once the merge is stored, `open` once the form has closed. */
export function useLanding(kind: MergeKind) {
  const root = useNavigationContainerRef()
  const { goTo, history, replaced } = usePlacesOpen()
  const showOnMap = useShowOnMap()
  /** Opens the survivor, where the source was not in front. */
  const opens = useRef<() => void>(undefined)
  const keyOf = (id: number) => markerKey(kind === 'blocks' ? 'block' : 'area', id)

  // Over the map a place may be open, whose sheet has to leave first.
  const openRoute = (id: number) =>
    onTab('') === '/explore' ? goTo(`/explore/routes/${id}`) : openPage(`/routes/${id}`)

  function landRoute({ source, survivor }: Pair) {
    const state = root.getRootState()
    const actions = landOn(state, [String(source.id), source.uuid], String(survivor.id))
    actions.forEach((action) => root.dispatch(action))
    return actions.some((action) => action.source === topOfTab(state))
  }

  function landPlace({ source, survivor }: Pair) {
    const from = keyOf(source.id)
    replaced(from, keyOf(survivor.id))
    return onTab('') === '/explore' && history.visits.at(-1)?.key === from
  }

  return {
    /** `isOpen`: whether the form still stands. One that was left opens nothing over what came after it. */
    land: (pair: Pair, isOpen: boolean) => {
      const inFront = kind === 'routes' ? landRoute(pair) : landPlace(pair)
      const { id } = pair.survivor
      if (isOpen && !inFront) opens.current = () => (kind === 'routes' ? openRoute(id) : showOnMap(keyOf(id)))
    },
    open: () => {
      opens.current?.()
      opens.current = undefined
    },
  }
}
