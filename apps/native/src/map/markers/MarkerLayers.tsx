import { MAP_THEMES } from '@grnyte/shared/map/markers/look'
import { GeoJSONSource, Images, Layer } from '@maplibre/maplibre-react-native'
import { useMemo, useState } from 'react'
import { NO_CHANGES } from './fading/changes'
import { isWaiting } from './fading/stages'
import { useFading } from './fading/useFading'
import { markerImage } from './images/images'
import { useMarkerImages } from './images/useMarkerImages'
import { useSettled } from './images/useSettled'
import { nameLayers, sureFeatures, sureLayers } from './layers/nameLayers'
import { outlineLayers, SelectedOutline } from './layers/outlineLayers'
import { clearLayers, markerLayers, previewLayers } from './layers/pointLayers'
import { over, STACK } from './layers/stack'
import { hullFeatures, imageOf, joinPlans, layerPlan, openIn, pointFeatures, type Scheme } from './layout/features'
import { nameLook } from './layout/nameLook'
import { makeRoom, sureNames } from './layout/names'
import type { Place } from './places/places'
import { SelectedMarker } from './SelectedMarker'
import { SelectedName } from './SelectedName'

const NOWHERE: Place[] = []
const NO_FADE = { ...NO_CHANGES, turn: 0 as const }
const EMPTY: GeoJSON.FeatureCollection = { features: [], type: 'FeatureCollection' }

interface Props {
  places: Place[]
  primary: string
  scheme: Scheme
  selected?: Place
  /** Where the map rests, as the shared rules count it. */
  zoom: number
  /** Where it is right now. */
  zoomNow: () => number | undefined
}

/** Areas, sectors, blocks and parking spots on a `BaseMap`, by the `map/markers` spec. Mount it afresh
 *  for another scheme: every image and layer of the old one goes with its style. */
export function MarkerLayers({ places: wanted, primary, scheme, selected, zoom, zoomNow }: Props) {
  const theme = MAP_THEMES[scheme]
  // By hand: the compiler holds none of these, and a large region takes half a second to lay out.
  const { fading, show } = useFading(scheme, zoomNow)
  const groups = useMarkerImages(wanted, scheme, zoom, show)
  const places = fading?.places ?? NOWHERE
  const { look, names, plan: needed } = useMemo(() => layout(places, scheme), [places, scheme])
  const { came, fresh, gone, left, turn } = fading ?? NO_FADE
  const waiting = fading != null && isWaiting(fading)
  // Back to one layer in a single step: drawn by two at once, a tint would show twice as strong.
  const hulls = useMemo(
    () => (waiting ? hullFeatures(places, { came, left, turn }) : hullFeatures(places)),
    [came, left, places, turn, waiting],
  )
  const points = useMemo(() => pointFeatures(places, look, { fresh, gone, turn }), [fresh, gone, look, places, turn])
  const [plan, setPlan] = useState(needed)
  const joined = joinPlans(plan, needed)
  if (JSON.stringify(joined) !== JSON.stringify(plan)) setPlan(joined)
  const sure = useMemo(
    () =>
      sureFeatures(places, selected == null ? names : new Map([...names, ...makeRoom(names, places, selected, look)])),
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
              <Layer id={id} key={id} type="symbol" />
            ))}
          </GeoJSONSource>
          <GeoJSONSource data={hulls} id="hulls">
            {outlineLayers(plan, { fading, open, theme })}
          </GeoJSONSource>

          <SelectedOutline place={selected} primary={primary} theme={theme} />

          <GeoJSONSource data={points} id="points">
            {[
              ...previewLayers(plan, { theme }),
              ...nameLayers(plan, { gap: look.gap, open, theme }),
              ...markerLayers(plan, { again, fading, open, scheme }),
              ...clearLayers(plan, { again, scheme }),
            ]}
          </GeoJSONSource>

          {selected != null && ring != null && (
            <SelectedMarker again={ringAgain} beforeId={over('clear')} place={selected} ring={ring} />
          )}

          <GeoJSONSource data={sure} id="sure">
            {sureLayers(plan, { open, theme })}
          </GeoJSONSource>

          {selected != null && (
            <SelectedName look={{ ...look, selected: selected.key }} place={selected} theme={theme} />
          )}
        </>
      )}
    </>
  )
}

/** Everything drawn that depends only on the places and the scheme: a selection costs no new layout. */
function layout(places: Place[], scheme: Scheme) {
  const look = { ...nameLook(scheme), scheme }
  return {
    look,
    names: sureNames(places, look),
    plan: layerPlan(places),
  }
}
