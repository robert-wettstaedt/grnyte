import type { MapFocus } from '@grnyte/shared/map/camera'
import { isParsedFilterActive } from '@grnyte/shared/map/explore/filter'
import { useNavigation, usePathname } from 'expo-router'
import { StackActions } from 'expo-router/react-navigation'
import { useDeferredValue, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Platform, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { loadingOffer } from '../../../map/explore/match/loadingOffer'
import { useMatches } from '../../../map/explore/match/useMatches'
import { useOpenPlace } from '../../../map/explore/open/useOpenPlace'
import { SearchCover } from '../../../map/explore/results/SearchCover'
import { rowShown } from '../../../map/explore/search/rowShown'
import { SearchRow } from '../../../map/explore/search/SearchRow'
import { useMapSearch } from '../../../map/explore/search/useMapSearch'
import { useSpokenAnswer } from '../../../map/explore/spoken/useSpokenAnswer'
import { useExplore } from '../../../map/explore/state'
import { MARKERS } from '../../../map/layers/entries'
import { useRegionLayers } from '../../../map/layers/region/useRegionLayers'
import { useMapLayers } from '../../../map/layers/state'
import { useMapLocation } from '../../../map/location/read/LocationProvider'
import { toShared } from '../../../map/markers/layout/bands'
import { MarkerMap } from '../../../map/markers/MarkerMap'
import type { Place } from '../../../map/markers/places/places'
import { RESULTS } from '../../../map/place/history/history'
import { PlacePanel } from '../../../map/place/panel/PlacePanel'
import { usePlacesOpen } from '../../../map/place/places'
import { coveredBy, mapInView } from '../../../map/place/surface'
import { useBarInset } from '../../../shell/barInset'
import { usePillOffer } from '../../../ui/pill/usePillOffer'
import type { SearchFieldRef } from '../../../ui/search/SearchFieldRef'

/** What the search row covers, below the status bar. */
const ROW = 60

// Metro started with `EXPO_PUBLIC_MAP_AT=<long>,<lat>,<zoom>` starts there: one region is measured that way.
const [long, lat, zoom] = (process.env.EXPO_PUBLIC_MAP_AT ?? '').split(',').map(Number)
const START: MapFocus | undefined = Number.isFinite(zoom) ? { center: [lat, long], zoom: toShared(zoom) } : undefined

/** The reader's regions on the map. */
// fallow-ignore-next-line complexity -- lays out what lies over the map; checked on devices, its rules have tests
export default function Explore() {
  const insets = useSafeAreaInsets()
  // iOS counts its tab bar into the safe area, Android's floating bar is only in the other.
  const bottom = Math.max(useBarInset(), insets.bottom)
  const { hidden, setView } = useMapLayers()
  const { filter, search } = useExplore()
  const row = useRef<SearchFieldRef>(null)
  // The map's own copy: a large region takes seconds to draw, and the filter button must not wait for it.
  const narrowedBy = useDeferredValue(filter)
  const { answered, matches, synced } = useMatches(narrowedBy, search)
  const { aim, arrived, goTo, header, history, map, moveTo, surface, tap, typing, up, wanted } = usePlacesOpen()
  const front = history.visits.at(-1)?.key
  const open = front === RESULTS ? undefined : front
  const { place, places } = useOpenPlace(matches, open)
  const { height } = useWindowDimensions()
  const cover = coveredBy({ header, rest: aim, surface, window: { ...insets, height } }, Platform.OS)
  const covers = Math.max(cover.bottom, bottom)
  const regionLayers = useRegionLayers()
  const location = useMapLocation()
  const filtered = isParsedFilterActive(filter)
  // Beside the panel an iPad has its tabs at the top, and iOS moves them down once they stand there alone.
  const withTabs = surface === 'panel' && Platform.OS === 'ios'
  const narrowed = rowShown({ filtered, focused: typing, placeOpen: true, search, withTabs })
  /** What covers the top while a place is open. */
  const above = insets.top + (narrowed ? ROW : 0)
  const ready = places != null && regionLayers != null
  // Below a page a link opened: iOS puts a map that comes into view for the first time back to its start, off any place
  // opened before that.
  const inView = mapInView(usePathname())
  const [seen, setSeen] = useState(false)
  if (ready && inView && !seen) setSeen(true)
  /** Only the map behind the list on a phone: beside the panel it stays in use. */
  const covered = typing && surface !== 'panel'
  const [drawn, setDrawn] = useState<Place[]>()
  usePillOffer(
    loadingOffer({
      answered,
      covered,
      drawn: drawn == null || drawn === places || hidden.has(MARKERS),
      pressed: filter !== narrowedBy,
      ready: ready && synced,
    }),
  )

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

  const { end, focused, pick, row: searching, searched } = useMapSearch(row, matches, places)
  useSpokenAnswer()

  return (
    <View style={{ flex: 1 }}>
      <SearchRow
        filtered={filtered}
        onFilter={() => {
          row.current?.blur()
          goTo('/map-filter')
        }}
        {...searching}
        ref={row}
        search={search}
        shown={rowShown({ filtered, focused: focused || typing, placeOpen: arrived, search, withTabs })}
      />
      {/* The map waits for its places, to start on them, and for the region layers: one added later loads the style again. */}
      {ready && seen && (
        <View
          accessibilityElementsHidden={covered}
          // Kept as a view of its own: one that comes and goes takes the map out of the window, and it loads again.
          collapsable={false}
          importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
          style={{ flex: 1 }}
        >
          <MarkerMap
            // The results have no place to frame, only the view they were left with.
            asked={
              front == null || history.move == null || (open == null && history.move.view == null)
                ? undefined
                : { ...history.move, key: front }
            }
            bottom={arrived ? covers : bottom}
            covered={[above, 0, covers, cover.left]}
            hidden={hidden}
            location={location}
            margins={[insets.top + ROW, 40, bottom + 40, 40]}
            onCredits={() => goTo('/map-credits')}
            onDrawn={setDrawn}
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
            searched={searched}
            selected={place}
            start={START}
          />
        </View>
      )}
      {surface !== 'sheet' && <PlacePanel bottom={bottom} top={above} />}
      {typing && (
        <SearchCover
          bottom={bottom}
          onEnd={end}
          // iOS gives a field that has the focus it back later, which would start the search again over an open place.
          onLeave={() => row.current?.blur()}
          onPick={pick}
          top={insets.top + ROW}
        />
      )}
    </View>
  )
}
