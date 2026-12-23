import { isParsedFilterActive } from '@grnyte/shared/map/explore/filter'
import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMatches } from '../../../map/explore/match/useMatches'
import { rowShown } from '../../../map/explore/search/rowShown'
import { SearchRow, type SearchRowRef } from '../../../map/explore/search/SearchRow'
import { useExplore } from '../../../map/explore/state'
import { useOpenPlace } from '../../../map/explore/useOpenPlace'
import { useRegionLayers } from '../../../map/layers/region/useRegionLayers'
import { useMapLayers } from '../../../map/layers/state'
import { MarkerMap } from '../../../map/markers/MarkerMap'
import { useBarInset } from '../../../shell/barInset'
import { PlaceSheet, SHEET } from '../../../temp/map/PlaceSheet'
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
  const { asked, place, places, select, showAgain } = useOpenPlace(matches)
  const regionLayers = useRegionLayers()
  const filtered = isParsedFilterActive(filter)
  const narrowed = rowShown({ filtered, focused: false, placeOpen: true, search })
  const ready = places != null && regionLayers != null
  usePillOffer(ready && synced ? undefined : LOADING)

  return (
    <View style={{ flex: 1 }}>
      <SearchRow
        filtered={filtered}
        onFilter={() => {
          row.current?.blur()
          router.navigate('/map-filter')
        }}
        onFocus={setFocused}
        onSearch={setSearch}
        ref={row}
        search={search}
        shown={rowShown({ filtered, focused, placeOpen: place != null, search })}
      />
      {/* The map waits for its places, to start on them, and for the region layers: one added later loads the style again. */}
      {ready && (
        <MarkerMap
          asked={asked}
          at={AT}
          bottom={bottom}
          covered={[insets.top + (narrowed ? ROW : 0), 0, SHEET + bottom, 0]}
          hidden={hidden}
          margins={[insets.top + ROW, 40, bottom + 40, 40]}
          onCredits={() => router.navigate('/map-credits')}
          onLayers={(view) => {
            setView(view)
            router.navigate('/map-layers')
          }}
          onSelect={(next) => {
            row.current?.blur()
            select(next)
          }}
          places={places}
          regionLayers={regionLayers}
          selected={place}
        />
      )}
      {place != null && (
        <PlaceSheet bottom={bottom} onClose={() => select(undefined)} onShow={showAgain} place={place} />
      )}
    </View>
  )
}
