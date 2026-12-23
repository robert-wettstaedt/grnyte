import { isParsedFilterActive } from '@grnyte/shared/map/explore/filter'
import { useNavigation } from 'expo-router'
import { StackActions } from 'expo-router/react-navigation'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Platform, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMatches } from '../../../map/explore/match/useMatches'
import { rowShown } from '../../../map/explore/search/rowShown'
import { SearchRow, type SearchRowRef } from '../../../map/explore/search/SearchRow'
import { useExplore } from '../../../map/explore/state'
import { useOpenPlace } from '../../../map/explore/useOpenPlace'
import { useRegionLayers } from '../../../map/layers/region/useRegionLayers'
import { useMapLayers } from '../../../map/layers/state'
import { MarkerMap } from '../../../map/markers/MarkerMap'
import { PlacePanel } from '../../../map/place/panel/PlacePanel'
import { usePlacesOpen } from '../../../map/place/places'
import { coveredBy } from '../../../map/place/surface'
import { useBarInset } from '../../../shell/barInset'
import type { PillOffer } from '../../../ui/pill/pill'
import { usePillOffer } from '../../../ui/pill/usePillOffer'

/** What the search row covers, below the status bar. */
const ROW = 60
const LOADING: PillOffer = { kind: 'syncing' }

// Metro started with `EXPO_PUBLIC_MAP_AT=<long>,<lat>,<zoom>` starts there: one region is measured that way.
const [long, lat, zoom] = (process.env.EXPO_PUBLIC_MAP_AT ?? '').split(',').map(Number)
const AT = Number.isFinite(zoom) ? { center: [long, lat] as [number, number], zoom } : undefined

/** The reader's regions on the map. */
// fallow-ignore-next-line complexity -- lays out what lies over the map; checked on devices, its rules have tests
export default function Explore() {
  const insets = useSafeAreaInsets()
  // iOS counts its tab bar into the safe area, Android's floating bar is only in the other.
  const bottom = Math.max(useBarInset(), insets.bottom)
  const { hidden, setView } = useMapLayers()
  const { filter, search, setSearch } = useExplore()
  const [focused, setFocused] = useState(false)
  const row = useRef<SearchRowRef>(null)
  const { matches, synced } = useMatches(filter, search)
  const { aim, arrived, goTo, header, history, map, moveTo, surface, tap, up, wanted } = usePlacesOpen()
  const open = history.visits.at(-1)?.key
  const { place, places } = useOpenPlace(matches, open)
  const { height } = useWindowDimensions()
  const cover = coveredBy({ header, rest: aim, surface, window: { ...insets, height } }, Platform.OS)
  const covers = Math.max(cover.bottom, bottom)
  const regionLayers = useRegionLayers()
  const filtered = isParsedFilterActive(filter)
  // Beside the panel an iPad has its tabs at the top, and iOS moves them down once they stand there alone.
  const withTabs = surface === 'panel' && Platform.OS === 'ios'
  const narrowed = rowShown({ filtered, focused: false, placeOpen: true, search, withTabs })
  /** What covers the top while a place is open. */
  const above = insets.top + (narrowed ? ROW : 0)
  const ready = places != null && regionLayers != null
  usePillOffer(ready && synced ? undefined : LOADING)

  const navigation = useNavigation()
  const bringUp = useEffectEvent(() => {
    const stack = navigation.getState()
    // A link to a place puts its sheet there by itself, before that one tells that it is up.
    if (stack?.routes.some(({ name }) => name === 'place')) return
    navigation.dispatch({ ...StackActions.push('place'), target: stack?.key })
  })
  const missing = wanted && !up
  useEffect(() => {
    if (missing) bringUp()
  }, [missing])

  return (
    <View style={{ flex: 1 }}>
      <SearchRow
        filtered={filtered}
        onFilter={() => {
          row.current?.blur()
          goTo('/map-filter')
        }}
        onFocus={setFocused}
        onSearch={setSearch}
        ref={row}
        search={search}
        shown={rowShown({ filtered, focused, placeOpen: arrived, search, withTabs })}
      />
      {/* The map waits for its places, to start on them, and for the region layers: one added later loads the style again. */}
      {ready && (
        <MarkerMap
          asked={open == null || history.move == null ? undefined : { ...history.move, key: open }}
          at={AT}
          bottom={arrived ? covers : bottom}
          covered={[above, 0, covers, cover.left]}
          hidden={hidden}
          margins={[insets.top + ROW, 40, bottom + 40, 40]}
          onCredits={() => goTo('/map-credits')}
          onLayers={(view) => {
            setView(view)
            goTo('/map-layers')
          }}
          onSelect={(next) => {
            row.current?.blur()
            if (next != null) tap(next.key)
            else if (surface !== 'panel') moveTo(0)
          }}
          places={places}
          ref={map}
          regionLayers={regionLayers}
          selected={place}
        />
      )}
      {surface !== 'sheet' && <PlacePanel bottom={bottom} top={above} />}
    </View>
  )
}
