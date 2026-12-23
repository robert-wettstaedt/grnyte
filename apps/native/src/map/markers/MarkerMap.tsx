import { fromMercator } from '@grnyte/shared/geo/mercator'
import { createCamera, type LatLng, type MapCameraClaim, type MapFocus } from '@grnyte/shared/map/camera'
import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import type { Box } from '@grnyte/shared/map/reveal'
import { BLOCK_LABEL_ZOOM } from '@grnyte/shared/map/tiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import {
  Camera,
  type CameraRef,
  type InitialViewState,
  type MapRef,
  type PressEvent,
  type ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { StyleSheet, useWindowDimensions, View, type NativeSyntheticEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ROUND_BUTTON, RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import { BaseMap } from '../BaseMap'
import { focusOf } from '../camera/focus'
import { createView, type Padding } from '../camera/view'
import { CREDIT_LINE, CREDIT_SPACE } from '../layers/credits/CreditCorner'
import { MARKERS, type LayerView } from '../layers/entries'
import { useScheme } from '../useMapTheme'
import { ZoomActions } from '../ZoomActions'
import { nameLayerIds } from './layers/nameLayers'
import { toShared } from './layout/bands'
import { layerPlan } from './layout/features'
import { nameLook } from './layout/nameLook'
import { selectionBoxes } from './layout/selection'
import { tappedPlace } from './layout/tap'
import { MarkerLayers } from './MarkerLayers'
import type { Place } from './places/places'

/** As the shared rules count it: the last one region layers are used at. */
const MAX_ZOOM = 23
/** Kept free around a place opened from outside the map: its name hangs below it. */
const FOCUS_MARGIN = 40
/** Android's compact height: a phone held sideways. */
const LOW = 480

interface Props {
  /** `selected` was opened from outside the map, or "Show on map" was pressed. Asking again counts `request` up. */
  asked?: { key: string; request: number }
  /** Where the map starts instead of on its content, in MapLibre's zoom. */
  at?: { center: [long: number, lat: number]; zoom: number }
  /** Points at the bottom that the tab bar covers. The safe area unless given. */
  bottom?: number
  /** Points of each edge that something covers once a place is open. */
  covered?: Padding
  /** Keys of the layers switched off. */
  hidden?: ReadonlySet<string>
  /** Points of each edge kept free around the content the map starts on. */
  margins?: Padding
  onCredits: () => void
  /** The layers button, with what the map shows. */
  onLayers: (view: LayerView) => void
  /** A tap on a place, or on nothing. */
  onSelect: (place: Place | undefined) => void
  places: Place[]
  regionLayers?: MapLayer[]
  selected?: Place
}

/** A base map with the guidebook's markers, its camera moved by the shared rules only (`map/camera-ownership`). */
export function MarkerMap({
  asked,
  at,
  bottom: barred,
  covered = [0, 0, 0, 0],
  hidden,
  margins = [40, 40, 80, 40],
  onCredits,
  onLayers,
  onSelect,
  places,
  regionLayers,
  selected,
}: Props) {
  const insets = useSafeAreaInsets()
  const bottom = barred ?? insets.bottom
  const scheme = useScheme()
  const map = useRef<MapRef>(null)
  const [{ attach, camera, view }] = useState(createRig)
  const [size, setSize] = useState<[number, number]>([0, 0])
  /** Set once the map's size is known and something had the chance to frame it, so its first frame is in place. */
  const [start, setStart] = useState<{ view?: InitialViewState }>()
  const [zoom, setZoom] = useState(0)
  const marked = !hidden?.has(MARKERS)
  /** Where the credit and the buttons start: above what covers the map once a place is open. */
  const free = selected == null ? bottom : covered[2]
  /** No height for the buttons above the credit: they stand beside it. */
  const low = useWindowDimensions().height < LOW

  /** Who moves the camera now, and to what. An open place claims it before its row is there to frame. */
  function wanted(): { claim?: MapCameraClaim; focus?: MapFocus | null } {
    if (asked != null) {
      const [top, right, bottom, left] = covered.map((edge) => edge + FOCUS_MARGIN)
      return {
        claim: { key: `${asked.key}:${asked.request}`, kind: 'entity' },
        focus: selected && focusOf(selected, [top, right, bottom, left]),
      }
    }
    if (at == null || start != null) return {}
    return {
      claim: { key: 'start', kind: 'reader' },
      focus: { center: [at.center[1], at.center[0]], zoom: toShared(at.zoom) },
    }
  }

  function frame(next: [number, number]) {
    view.resize(next, margins)
    const { claim, focus } = wanted()
    camera.claim(claim)
    if (focus != null) camera.applyFocus(view, focus, claim)
    else camera.fitContent(view, blockPoints(places))
  }

  const onChange = useEffectEvent(() => {
    if (start != null) frame(size)
  })
  // The edges too: the tab bar's height can arrive after the first frame.
  const [above, , below] = margins
  useEffect(() => onChange(), [places, asked?.key, asked?.request, above, below])

  function onMoving({ nativeEvent }: NativeSyntheticEvent<ViewStateChangeEvent>) {
    const { center, userInteraction, zoom: at } = nativeEvent
    if (userInteraction) camera.readerMoved()
    view.seen({ byHand: userInteraction, center, zoom: at })
  }

  async function onPress({ nativeEvent: { lngLat, point } }: NativeSyntheticEvent<PressEvent>) {
    if (map.current == null) return
    // Nothing to hit, but a tap still closes the open place.
    if (!marked) return onSelect(undefined)
    const [named, nativeZoom] = await Promise.all([
      map.current.queryRenderedFeatures(point, { layers: nameLayerIds(layerPlan(places)) }),
      map.current.getZoom(),
    ])
    const names = named.map(({ properties }) => String(properties?.key))
    const place = tappedPlace(places, { finger: lngLat, names, selected: selected?.key, zoom: toShared(nativeZoom) })
    onSelect(place)
    const [centre, zoomNow] = [view.getCenter(), view.getZoom()]
    if (place == null || centre == null || zoomNow == null) return
    const [top, right, bottom, left] = covered
    // The buttons stay over the map beside an open place.
    const buttons = insets.right + 8 + ROUND_BUTTON
    const clear: Box = [left, top, size[0] - Math.max(right, buttons), size[1] - bottom - CREDIT_LINE]
    const { boxAt, outlineAt } = selectionBoxes(
      place,
      { centre: fromMercator([centre[0], centre[1]]), size, zoom: zoomNow },
      nameLook(scheme),
    )
    camera.reveal(view, boxAt, clear, [size[0] / 2, size[1] / 2], outlineAt)
  }

  async function openLayers() {
    if (map.current == null) return
    const [bounds, nativeZoom] = await Promise.all([map.current.getBounds(), map.current.getZoom()])
    onLayers({ bounds, zoom: toShared(nativeZoom) })
  }

  return (
    // Measured before the map is there: MapLibre's own view reports no size.
    <View
      onLayout={({ nativeEvent: { layout } }) => {
        const next: [number, number] = [layout.width, layout.height]
        setSize(next)
        if (start != null) return view.resize(next, margins)
        frame(next)
        const first = view.first()
        setZoom(Math.floor(toShared(first?.zoom ?? 0)))
        setStart({ view: first })
      }}
      style={StyleSheet.absoluteFill}
    >
      <ZoomActions bottom={bottom} onZoom={(levels) => camera.zoomBy(view, levels)} top={margins[0]} />
      {start != null && (
        <BaseMap
          bottom={free}
          creditRight={low ? ROUND_BUTTON + 8 : 0}
          drawn={
            marked && (
              <MarkerLayers
                places={places}
                primary={BRAND_COLORS[scheme].tint}
                scheme={scheme}
                selected={selected}
                zoom={zoom}
                zoomNow={view.getZoom}
              />
            )
          }
          hidden={hidden}
          onCredits={onCredits}
          onPress={(event) => void onPress(event)}
          onRegionDidChange={(event) => {
            onMoving(event)
            // Whole levels: the zoom only orders which images are drawn next.
            setZoom(Math.floor(toShared(event.nativeEvent.zoom)))
          }}
          onRegionIsChanging={onMoving}
          onRegionWillChange={onMoving}
          ref={map}
          regionLayers={regionLayers}
          withNames
        >
          <Camera initialViewState={start.view} maxZoom={MAX_ZOOM - 1} ref={attach} />
        </BaseMap>
      )}
      <View
        style={{
          bottom: free + (low ? 8 : CREDIT_SPACE),
          gap: 8,
          position: 'absolute',
          right: insets.right + 8,
        }}
      >
        <RoundButton icon="layers" label={m.map_toggleLayers()} onPress={() => void openLayers()} testID="layers" />
      </View>
    </View>
  )
}

function createRig() {
  let mover: CameraRef | null = null
  return {
    attach: (ref: CameraRef | null) => {
      mover = ref
    },
    camera: createCamera(BLOCK_LABEL_ZOOM),
    view: createView({
      maxZoom: MAX_ZOOM,
      // With an easing: without one Android jumps.
      move: (stop) => void mover?.setStop({ ...stop, easing: 'ease' }),
    }),
  }
}

const blockPoints = (places: Place[]): LatLng[] =>
  places.filter(({ kind }) => kind === 'block').map(({ at: [long, lat] }) => [lat, long])
