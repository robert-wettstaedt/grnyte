import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import type { Box } from '@grnyte/shared/map/reveal'
import {
  Camera,
  type CameraRef,
  type InitialViewState,
  type MapRef,
  type PressEvent,
} from '@maplibre/maplibre-react-native'
import { useRef, useState } from 'react'
import { View, type NativeSyntheticEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BaseMap } from '../BaseMap'
import { CREDIT_SPACE } from '../layers/credits/CreditCorner'
import { MARKERS, type LayerView } from '../layers/entries'
import { LayersButton } from '../layers/LayersButton'
import { useScheme } from '../useMapTheme'
import { toNative, toShared } from './layout/bands'
import { layerPlan, nameLayers } from './layout/features'
import { nameLook } from './layout/nameLook'
import { selectionMove } from './layout/selection'
import { tappedPlace } from './layout/tap'
import { MarkerLayers } from './MarkerLayers'
import type { Place } from './places/places'

// shortcut: grnyte's violet written out, the theme module (#1265) replaces it.
const PRIMARY = '#7b45a8'
const MOVE_MS = 300

interface Props {
  /** Points of each edge that something covers once a place is open: top, right, bottom, left. */
  covered?: [top: number, right: number, bottom: number, left: number]
  /** Keys of the layers switched off. */
  hidden?: ReadonlySet<string>
  onCredits: () => void
  /** The layers button, with what the map shows. */
  onLayers: (view: LayerView) => void
  /** A tap on a place, or on nothing. */
  onSelect: (place: Place | undefined) => void
  places: Place[]
  regionLayers?: MapLayer[]
  selected?: Place
  /** Where the map starts, in MapLibre's zoom. */
  view?: InitialViewState
}

/** A base map with the guidebook's markers: a tap selects, and the map moves only as far as the selection needs to
 *  show in the part nothing covers. */
export function MarkerMap({
  covered = [0, 0, 0, 0],
  hidden,
  onCredits,
  onLayers,
  onSelect,
  places,
  regionLayers,
  selected,
  view: firstView,
}: Props) {
  const insets = useSafeAreaInsets()
  const scheme = useScheme()
  const map = useRef<MapRef>(null)
  const camera = useRef<CameraRef>(null)
  const [size, setSize] = useState<[number, number]>([0, 0])
  const [zoom, setZoom] = useState(Math.floor(toShared(firstView?.zoom ?? 0)))
  const marked = !hidden?.has(MARKERS)

  async function onPress({ nativeEvent: { lngLat, point } }: NativeSyntheticEvent<PressEvent>) {
    const view = map.current
    if (view == null) return
    // Nothing to hit, but a tap still closes the open place.
    if (!marked) return onSelect(undefined)
    const [named, nativeZoom, centre] = await Promise.all([
      view.queryRenderedFeatures(point, { layers: nameLayers(layerPlan(places)) }),
      view.getZoom(),
      view.getCenter(),
    ])
    const names = named.map(({ properties }) => String(properties?.key))
    const at = toShared(nativeZoom)
    const place = tappedPlace(places, { finger: lngLat, names, selected: selected?.key, zoom: at })
    onSelect(place)
    if (place == null) return
    const [top, right, bottom, left] = covered
    const free: Box = [left, top, size[0] - right, size[1] - bottom]
    const move = selectionMove(place, { centre, size, zoom: at }, free, nameLook(scheme))
    if (move != null) camera.current?.easeTo({ center: move.centre, duration: MOVE_MS, zoom: toNative(move.zoom) })
  }

  async function openLayers() {
    if (map.current == null) return
    const [bounds, nativeZoom] = await Promise.all([map.current.getBounds(), map.current.getZoom()])
    onLayers({ bounds, zoom: toShared(nativeZoom) })
  }

  return (
    <>
      <BaseMap
        drawn={
          marked && <MarkerLayers places={places} primary={PRIMARY} scheme={scheme} selected={selected} zoom={zoom} />
        }
        hidden={hidden}
        onCredits={onCredits}
        onLayout={({ nativeEvent: { layout } }) => setSize([layout.width, layout.height])}
        onPress={(event) => void onPress(event)}
        // Whole levels: the zoom only orders which images are drawn next.
        onRegionDidChange={({ nativeEvent }) => setZoom(Math.floor(toShared(nativeEvent.zoom)))}
        ref={map}
        regionLayers={regionLayers}
        withNames
      >
        <Camera initialViewState={firstView} ref={camera} />
      </BaseMap>
      <View
        style={{
          // Above what covers the map once a place is open.
          bottom: selected == null ? insets.bottom + CREDIT_SPACE : covered[2] + 8,
          position: 'absolute',
          right: insets.right + 8,
        }}
      >
        <LayersButton onPress={() => void openLayers()} />
      </View>
    </>
  )
}
