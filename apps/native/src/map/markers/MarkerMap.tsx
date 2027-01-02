import { fromMercator } from '@grnyte/shared/geo/mercator'
import { createCamera, type LatLng, type MapCameraClaim, type MapFocus } from '@grnyte/shared/map/camera'
import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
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
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { Animated, StyleSheet, useWindowDimensions, View, type NativeSyntheticEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ROUND_BUTTON, RoundButton } from '../../button/RoundButton'
import { switchedOn } from '../../feedback/haptics'
import { m } from '../../paraglide/messages'
import { useWindowSize } from '../../shell/useWindowSize'
import { useSpring } from '../../ui/motion/useSpring'
import { BaseMap } from '../BaseMap'
import { aimAt, picksSpot } from '../camera/aim'
import { focusOf } from '../camera/focus'
import { createRest } from '../camera/rest'
import { createView, type MapHandle, type MapView, type Padding } from '../camera/view'
import { CREDIT_LINE, CREDIT_SPACE } from '../layers/credits/CreditCorner'
import { MARKERS, type LayerView } from '../layers/entries'
import { LocationLayers } from '../location/LocationLayers'
import type { MapLocation } from '../location/read/useLocation'
import { useFollow } from '../location/useFollow'
import { useScheme } from '../useMapTheme'
import { ZoomActions } from '../ZoomActions'
import { nameLayerIds } from './layers/nameLayers'
import { toShared } from './layout/bands'
import { layerPlan } from './layout/features'
import { nameLook } from './layout/nameLook'
import { searchFocus } from './layout/searchFocus'
import { isOnScreen, selectionBoxes } from './layout/selection'
import { tappedPlace } from './layout/tap'
import { MarkerLayers } from './MarkerLayers'
import type { Place } from './places/places'

/** As the shared rules count it: the last one region layers are used at. */
const MAX_ZOOM = 23
/** Kept free around a place opened from outside the map: its name hangs below it. */
const FOCUS_MARGIN = 40

interface Aim {
  /** The map moved because the reader wanted it to: by hand, to a tapped spot or to where they stand. */
  onMoved: () => void
  /** The map starts to move under a hand or after a tap, and comes to rest. */
  onMoving: (moving: boolean) => void
  /** A tap picks its own spot, `[lat, long]`: the map stays where it is. Without it a tap brings its spot to the middle. */
  onTap?: (at: LatLng) => void
}

interface Props {
  /** The reader picks the point in the map's middle: a tap brings its spot there, and nothing opens. */
  aim?: Aim
  /** `selected` was opened from outside the map, or "Show on map" was pressed: the camera frames it, or goes to `view`.
   *  Asking again counts `request` up. */
  asked?: { key: string; request: number; view?: MapView }
  /** Points at the bottom that the tab bar or an open place covers: the credit and the buttons stand above. The safe area
   *  unless given. */
  bottom?: number
  /** Points of each edge that something covers once a place is open. */
  covered?: Padding
  /** Layers of the page's own, above the markers and under the reader's position. */
  extra?: ReactNode
  /** Keys of the layers switched off. */
  hidden?: ReadonlySet<string>
  /** Where the reader is, and the location button's press. */
  location: MapLocation
  /** Points of each edge kept free around the content the map starts on. */
  margins?: Padding
  onCredits: () => void
  /** Hears of `places` once their markers are on the map. A state's setter: another function would draw them again. */
  onDrawn?: (places: Place[]) => void
  /** The layers button, with what the map shows. No button without it. */
  onLayers?: (view: LayerView) => void
  /** A tap on a place, or on nothing. */
  onSelect?: (place: Place | undefined) => void
  places: Place[]
  /** Says where the map looks now. */
  ref?: Ref<MapHandle>
  regionLayers?: MapLayer[]
  /** A search that was sent: the matches the map draws, best first, once they answer its text. Framed once per
   *  `request`, only if none shows, and not after the reader has moved the map since. */
  searched?: { at?: readonly LonLat[]; request: number }
  selected?: Place
  /** Where the map starts instead of on its content. */
  start?: MapFocus
}

/** A base map with the guidebook's markers, its camera moved by the shared rules only (`map/camera-ownership`). */
export function MarkerMap({
  aim,
  asked,
  bottom: barred,
  covered = [0, 0, 0, 0],
  extra,
  hidden,
  location,
  margins = [40, 40, 80, 40],
  onCredits,
  onDrawn,
  onLayers,
  onSelect,
  places,
  ref,
  regionLayers,
  searched,
  selected,
  start: first,
}: Props) {
  const insets = useSafeAreaInsets()
  const bottom = barred ?? insets.bottom
  const scheme = useScheme()
  const map = useRef<MapRef>(null)
  /** The map goes where the reader goes, until they move it. */
  const [following, setFollowing] = useState(false)
  const [{ attach, camera, view }] = useState(() => createRig(setFollowing))
  const [size, setSize] = useState<[number, number]>([0, 0])
  /** Set once the map's size is known and something had the chance to frame it, so its first frame is in place. */
  const [start, setStart] = useState<{ scale: number; view?: InitialViewState }>()
  // A new display density makes a new map (`BaseMap`): it starts where the one before looked.
  const { scale } = useWindowDimensions()
  if (start != null && start.scale !== scale) setStart({ scale, view: view.first() })
  const [zoom, setZoom] = useState(0)
  const marked = !hidden?.has(MARKERS)
  /** No height for the buttons above the credit: they stand beside it. */
  const low = useWindowSize().height === 'compact'
  /** What the button group takes from the right: side by side in a low window. */
  const buttonsWidth = (low ? 2 : 1) * (ROUND_BUTTON + 8)
  const translateY = useSpring(-bottom)

  /** What the camera shows. */
  function looking() {
    const [centre, zoom] = [view.getCenter(), view.getZoom()]
    return centre == null || zoom == null ? undefined : { centre: fromMercator([centre[0], centre[1]]), zoom }
  }

  useImperativeHandle(ref, () => ({
    view: () => {
      const now = looking()
      return now && { center: [now.centre[1], now.centre[0]], zoom: now.zoom }
    },
  }))

  /** Who moves the camera now, and to what. An open place claims it before its row is there to frame. */
  function wanted(): { claim?: MapCameraClaim; focus?: MapFocus | null } {
    if (asked?.view != null) return { claim: { key: `back:${asked.request}`, kind: 'reader' }, focus: asked.view }
    if (asked != null) {
      const [top, right, bottom, left] = covered.map((edge) => edge + FOCUS_MARGIN)
      return {
        claim: { key: `${asked.key}:${asked.request}`, kind: 'entity' },
        focus: selected && focusOf(selected, [top, right, bottom, left]),
      }
    }
    if (searched?.at != null) {
      const focus = searchedFocus(searched.at, searched.request)
      return focus == null ? {} : { claim: { key: `search:${searched.request}`, kind: 'entity' }, focus }
    }
    return first == null || start != null ? {} : { claim: { key: 'start', kind: 'reader' }, focus: first }
  }

  /** Decided once per search: what changes the drawn places later must not move the map again. */
  const decided = useRef<{ focus: MapFocus | null; request: number }>(undefined)
  /** The search during which the reader moved the map. */
  const movedIn = useRef<number>(undefined)
  function searchedFocus(at: readonly LonLat[], request: number): MapFocus | null {
    if (movedIn.current === request) return null
    if (decided.current?.request === request) return decided.current.focus
    const now = seen(size)
    if (now == null) return null
    const [top, right, bottom, left] = covered
    const free: Box = [left, top, size[0] - right, size[1] - bottom]
    const [above, beside, below, before] = covered.map((edge) => edge + FOCUS_MARGIN)
    const focus = searchFocus(at, now, free, [above, beside, below, before])
    decided.current = { focus, request }
    return focus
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
  const answered = searched?.at != null
  useEffect(() => onChange(), [places, asked?.key, asked?.request, searched?.request, answered, above, below])

  /** What the camera shows with the map this large. */
  function seen(size: [number, number]) {
    const now = looking()
    return now && { ...now, size }
  }

  /** Moves a place out from under what covers the map. */
  function reveal(place: Place) {
    const now = seen(size)
    if (now == null) return
    const [top, right, bottom, left] = covered
    // The buttons stay over the map beside an open place.
    const buttons = insets.right + buttonsWidth
    const clear: Box = [left, top, size[0] - Math.max(right, buttons), size[1] - bottom - CREDIT_LINE]
    const { boxAt, outlineAt } = selectionBoxes(place, now, nameLook(scheme))
    camera.reveal(view, boxAt, clear, [size[0] / 2, size[1] / 2], outlineAt)
  }

  // A turned phone covers another part of the map. A place the reader has moved away from stays away.
  const before = useRef(size)
  const onSize = useEffectEvent(() => {
    const then = seen(before.current)
    before.current = size
    // Not while the map follows the reader: a reveal would take the camera from them.
    if (!following && selected != null && then != null && isOnScreen(selected, then)) reveal(selected)
  })
  useEffect(() => onSize(), [size])

  const onRest = useEffectEvent(async ({ isMoving }: ReturnType<typeof createRest>) => {
    const now = await map.current?.getViewState()
    // It moves again: the answer is old.
    if (now == null || isMoving()) return
    // As by hand: it ends the move that the view still counts on.
    view.seen({ byHand: true, center: now.center, zoom: now.zoom })
    aim?.onMoving(false)
  })
  const rest = useRef<ReturnType<typeof createRest>>(undefined)
  useEffect(() => {
    const next = createRest(() => void onRest(next))
    rest.current = next
    return next.ended
    // With a new density the map it would ask is another one.
  }, [scale])

  function onMoving({ nativeEvent }: NativeSyntheticEvent<ViewStateChangeEvent>) {
    const { center, userInteraction, zoom: at } = nativeEvent
    if (userInteraction) {
      camera.readerMoved()
      movedIn.current = searched?.request
    }
    view.seen({ byHand: userInteraction, center, zoom: at })
    rest.current?.moved()
    // Positions keep arriving: the pin would hop with each.
    if (!camera.isFollowingLocation) aim?.onMoving(true)
  }

  /** Not at the start of a move: a finger that only rests starts one too. */
  function onMovedOn(event: NativeSyntheticEvent<ViewStateChangeEvent>) {
    onMoving(event)
    const { userInteraction: byHand } = event.nativeEvent
    if (picksSpot({ byHand, following: camera.isFollowingLocation, position: location.position })) aim?.onMoved()
  }

  async function onPress({ nativeEvent: { lngLat, point } }: NativeSyntheticEvent<PressEvent>) {
    if (map.current == null) return
    if (aim?.onTap != null) return aim.onTap([lngLat[1], lngLat[0]])
    if (aim != null) {
      aimAt(camera, view, lngLat)
      rest.current?.moved()
      return aim.onMoved()
    }
    // Nothing to hit, but a tap still lowers the sheet of the open place.
    if (!marked) return onSelect?.(undefined)
    const [named, nativeZoom] = await Promise.all([
      map.current.queryRenderedFeatures(point, { layers: nameLayerIds(layerPlan(places), selected?.key) }),
      map.current.getZoom(),
    ])
    const names = named.map(({ properties }) => String(properties?.key))
    const place = tappedPlace(places, { finger: lngLat, names, selected: selected?.key, zoom: toShared(nativeZoom) })
    onSelect?.(place)
    if (place != null) reveal(place)
  }

  const follow = useFollow(camera, view, location, size, selected == null ? UNCOVERED : covered)
  async function locate() {
    if ((await follow()) && !following) switchedOn()
  }

  async function openLayers() {
    if (map.current == null || onLayers == null) return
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
        const framed = view.first()
        setZoom(Math.floor(toShared(framed?.zoom ?? 0)))
        setStart({ scale, view: framed })
      }}
      style={StyleSheet.absoluteFill}
    >
      <ZoomActions
        bottom={bottom}
        onPick={aim?.onMoved}
        onZoom={(levels) => camera.zoomBy(view, levels)}
        top={margins[0]}
      />
      {start != null && (
        <BaseMap
          // The picker is a page to go back from: a surface leaves its hole in the window, a black strip on the form.
          androidView={aim == null ? 'surface' : 'texture'}
          bottom={bottom}
          creditRight={low ? buttonsWidth : 0}
          drawn={
            <>
              {/* First: the markers go under its lowest layer. */}
              <LocationLayers position={location.position} />
              {marked && (
                <MarkerLayers
                  map={map}
                  onDrawn={onDrawn}
                  places={places}
                  primary={BRAND_COLORS[scheme].tint}
                  scheme={scheme}
                  selected={selected}
                  sight={view.sight}
                  zoom={zoom}
                >
                  {extra}
                </MarkerLayers>
              )}
              {!marked && extra}
            </>
          }
          hidden={hidden}
          onCredits={onCredits}
          onPress={(event) => void onPress(event)}
          onRegionDidChange={(event) => {
            onMovedOn(event)
            rest.current?.ended()
            aim?.onMoving(false)
            // Whole levels: the zoom only orders which images are drawn next.
            setZoom(Math.floor(toShared(event.nativeEvent.zoom)))
          }}
          onRegionIsChanging={onMovedOn}
          onRegionWillChange={onMoving}
          ref={map}
          regionLayers={regionLayers}
          withNames
        >
          <Camera initialViewState={start.view} maxZoom={MAX_ZOOM - 1} ref={attach} />
        </BaseMap>
      )}
      <Animated.View
        style={{
          bottom: low ? 8 : CREDIT_SPACE,
          flexDirection: low ? 'row' : 'column',
          gap: 8,
          position: 'absolute',
          right: insets.right + 8,
          transform: [{ translateY }],
        }}
      >
        {onLayers != null && (
          <RoundButton icon="layers" label={m.map_toggleLayers()} onPress={() => void openLayers()} testID="layers" />
        )}
        <RoundButton
          active={following}
          icon="locate"
          label={following ? m.map_followingLocation() : m.map_showMyLocation()}
          onPress={() => void locate()}
          testID="locate"
        />
      </Animated.View>
    </View>
  )
}

const UNCOVERED: Padding = [0, 0, 0, 0]

function createRig(onFollow: (following: boolean) => void) {
  let mover: CameraRef | null = null
  return {
    attach: (ref: CameraRef | null) => {
      mover = ref
    },
    camera: createCamera(BLOCK_LABEL_ZOOM, ({ kind }) => onFollow(kind === 'location')),
    view: createView({
      maxZoom: MAX_ZOOM,
      // With an easing: without one Android jumps.
      move: (stop) => void mover?.setStop({ ...stop, easing: 'ease' }),
    }),
  }
}

const blockPoints = (places: Place[]): LatLng[] =>
  places.filter(({ kind }) => kind === 'block').map(({ at: [long, lat] }) => [lat, long])
