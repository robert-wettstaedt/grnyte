import { MAP_THEMES } from '@grnyte/shared/map/markers/look'
import { GeoJSONSource, Images, Layer, type MapRef } from '@maplibre/maplibre-react-native'
import { memo, useEffect, useEffectEvent, useMemo, useState, type ReactNode, type RefObject } from 'react'
import type { Sight } from '../camera/view'
import { NO_CHANGES } from './fading/changes'
import { isLaidOut, probeLayer, withProbe } from './fading/laidOut'
import { inSight, isWaiting } from './fading/stages'
import { useFading } from './fading/useFading'
import { useTrailing } from './fading/useTrailing'
import { markerImage } from './images/images'
import { useMarkerImages } from './images/useMarkerImages'
import { useSettled } from './images/useSettled'
import { nameLayers, sureFeatures, sureLayers } from './layers/nameLayers'
import { outlineLayers, SelectedOutline } from './layers/outlineLayers'
import { clearLayers, markerLayers, previewLayers } from './layers/pointLayers'
import { over, POSITION_LAYER, STACK } from './layers/stack'
import {
  asDrawn,
  fadingBands,
  hullFeatures,
  imageOf,
  joinPlans,
  layerPlan,
  openIn,
  pointFeatures,
  type Scheme,
} from './layout/features'
import { nameLook } from './layout/nameLook'
import { keepsName, makeRoom, sureNames } from './layout/names'
import type { Place } from './places/places'
import { SelectedMarker } from './SelectedMarker'
import { SelectedName } from './SelectedName'

const NOWHERE: Place[] = []
const NO_FADE = { ...NO_CHANGES, set: 0, turn: 0 as const }
const EMPTY: GeoJSON.FeatureCollection = { features: [], type: 'FeatureCollection' }

interface Props {
  /** Layers of the page's own, mounted after the stack and so above every marker. */
  children?: ReactNode
  /** The map, to ask what it draws. */
  map: RefObject<MapRef | null>
  /** Hears of `places` once the map has them, a state's setter. */
  onDrawn?: (places: Place[]) => void
  places: Place[]
  primary: string
  scheme: Scheme
  selected?: Place
  sight: () => Sight
  /** Where the map rests, as the shared rules count it. */
  zoom: number
}

/** Areas, sectors, blocks and parking spots on a `BaseMap`, by the `map/markers` spec. Mount it afresh
 *  for another scheme: every image and layer of the old one goes with its style. Memoised: the map around it draws
 *  again with every position and compass reading. */
export const MarkerLayers = memo(function MarkerLayers({
  children,
  map,
  onDrawn,
  places: wanted,
  primary,
  scheme,
  selected: opened,
  sight,
  zoom,
}: Props) {
  const theme = MAP_THEMES[scheme]
  // By hand: the compiler holds none of these, and a large region takes half a second to lay out.
  const { fading, show } = useFading(scheme, sight, (now) =>
    isLaidOut(now, (asked) => map.current?.queryRenderedFeatures(asked)),
  )
  const groups = useMarkerImages(wanted, scheme, { sight, zoom }, show)
  const places = fading?.places ?? NOWHERE
  useEffect(() => {
    if (fading?.places != null) onDrawn?.(fading.places)
  }, [fading?.places, onDrawn])
  // Its plain marker stays under the ring, so the ring goes where that one is drawn.
  const selected = opened && asDrawn(places, opened)
  const [layouts] = useState(() => new WeakMap<Place[], Layout>())
  const layoutOf = (all: Place[]) => {
    const known = layouts.get(all) ?? layout(all, scheme)
    layouts.set(all, known)
    return known
  }
  const { look, names, plan: needed } = layoutOf(places)
  // The map now takes a while to read the pictures, and the names can be placed meanwhile.
  const layAhead = useEffectEvent(() => layoutOf(wanted))
  useEffect(() => {
    const timer = setTimeout(layAhead)
    return () => clearTimeout(timer)
  }, [groups])
  const { came, fresh, gone, left, set, turn } = fading ?? NO_FADE
  const wide = fading?.wide
  const waiting = fading != null && isWaiting(fading)
  const box = fading?.box
  const near = useMemo(() => inSight({ box, places }, waiting), [box, places, waiting])
  // After the fade the data marks nothing: a tile then draws each marker and outline in its layer for good.
  // As text: the source would write it anew on every render, close to a megabyte.
  const hulls = useMemo(
    () => JSON.stringify(withProbe(hullFeatures(near, waiting ? { came, left, turn } : undefined), 'hulls', set)),
    [came, left, near, set, turn, waiting],
  )
  const points = useMemo(
    () =>
      JSON.stringify(withProbe(pointFeatures(near, look, waiting ? { fresh, gone, turn } : undefined), 'points', set)),
    [fresh, gone, look, near, set, turn, waiting],
  )
  const bands = useMemo(() => fadingBands({ came, fresh, left, places, wide }), [came, fresh, left, places, wide])
  const [plan, setPlan] = useState(needed)
  const joined = joinPlans(plan, needed)
  if (JSON.stringify(joined) !== JSON.stringify(plan)) setPlan(joined)
  const sure = useMemo(
    () =>
      JSON.stringify(
        sureFeatures(
          places,
          selected == null ? names : new Map([...names, ...makeRoom(names, places, selected, look)]),
        ),
      ),
    [look, names, places, selected],
  )
  const settled = useSettled(groups.length)
  // An image that arrives after its tile was laid out never shows, and a point ignores the spacing: changing it
  // only lays the tiles out again.
  const again = { 'symbol-spacing': 250 + (settled % 2) }
  const ring = selected == null ? undefined : `selected-${primary}-${imageOf(selected, scheme)}`
  // The ring is a new image with every selection, and needs its own layout once it has loaded.
  const ringAgain = { 'symbol-spacing': 250 + (useSettled(ring) % 2) }
  const open = selected == null ? undefined : openIn(places, selected)
  // A name fades in as a new symbol: the one it replaces stays until then, on a tap and on a close.
  // Only where both are drawn on one spot, or the name would show twice.
  const late = useTrailing(selected)
  // Asked once for each selection, where the map really is: a block's name can come in at a half zoom.
  const [chosen, setChosen] = useState({ at: zoom, key: selected?.key })
  if (chosen.key !== selected?.key) setChosen({ at: sight().zoom ?? zoom, key: selected?.key })
  const stays = (place?: Place) =>
    place != null && keepsName(place, chosen.at) && places.some(({ key }) => key === place.key)
  const named = late?.key === selected?.key || !stays(selected) ? open : undefined
  const leaving = late?.key !== selected?.key && stays(late) ? late : undefined
  const namesOpen = [leaving, selected].filter((place) => place != null)

  return (
    <>
      {groups.map((images, i) => (
        <Images images={images} key={i} />
      ))}
      {selected != null && ring != null && (
        <Images images={{ [ring]: markerImage(selected, theme, primary) }} key={ring} />
      )}
      {/* After the first images: a marker laid out on its placeholder is a speck until the next layout. */}
      {fading != null && (
        <>
          <GeoJSONSource data={EMPTY} id="stack">
            {STACK.map((id) => (
              <Layer beforeId={POSITION_LAYER} id={id} key={id} type="symbol" />
            ))}
          </GeoJSONSource>
          {children}
          <GeoJSONSource data={hulls} id="hulls">
            {[probeLayer('hulls'), ...outlineLayers(plan, { bands, fading, open, theme })]}
          </GeoJSONSource>

          <SelectedOutline place={selected} primary={primary} theme={theme} />

          <GeoJSONSource data={points} id="points">
            {[
              probeLayer('points'),
              ...previewLayers(plan, { theme }),
              ...nameLayers(plan, { gap: look.gap, open: named, theme }),
              ...markerLayers(plan, { again, bands, fading, scheme }),
              ...clearLayers(plan, { scheme }),
            ]}
          </GeoJSONSource>

          {selected != null && ring != null && (
            <SelectedMarker
              again={ringAgain}
              beforeId={over('clear')}
              place={selected}
              ring={ring}
              settled={named != null}
            />
          )}

          <GeoJSONSource data={sure} id="sure">
            {sureLayers(plan, { open: named, theme })}
          </GeoJSONSource>

          {namesOpen.map((place) => (
            <SelectedName
              key={place.key}
              look={look}
              place={place}
              settled={named != null && place === selected}
              theme={theme}
            />
          ))}
        </>
      )}
    </>
  )
})

type Layout = ReturnType<typeof layout>

/** Everything drawn that depends only on the places and the scheme: a selection costs no new layout. */
function layout(places: Place[], scheme: Scheme) {
  const look = { ...nameLook(scheme), scheme }
  return {
    look,
    names: sureNames(places, look),
    plan: layerPlan(places),
  }
}
