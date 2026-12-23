import { fade, type Zooms } from '@grnyte/shared/map/markers/fade'
import {
  HULL_ORDER,
  HULL_TINT_OPACITY,
  LABEL_PRIORITY,
  MAP_THEMES,
  MARKER_ORDER,
  PREVIEW_DOT_SIZE,
  PREVIEW_OPACITY,
  SHADOW_WIDTH,
  type MarkerKind,
} from '@grnyte/shared/map/markers/look'
import type { Side } from '@grnyte/shared/map/markers/names'
import { markerRadius, markerZooms } from '@grnyte/shared/map/markers/tap'
import type { FilterSpecification } from '@maplibre/maplibre-gl-style-spec'
import { GeoJSONSource, Images, Layer } from '@maplibre/maplibre-react-native'
import { useMemo, useState } from 'react'
import { Platform } from 'react-native'
import { NAME_FONT } from '../glyphs'
import { NO_CHANGES } from './fading/changes'
import { opacityOf } from './fading/stages'
import { useFading } from './fading/useFading'
import { markerImage } from './images/images'
import { useMarkerImages } from './images/useMarkerImages'
import { useSettled } from './images/useSettled'
import { drawnRange, expression, get, noPadding, onZoom, solidRange, toNative } from './layout/bands'
import {
  bareFrom,
  hullFeatures,
  imageOf,
  joinPlans,
  layerPlan,
  NAME_SIZE,
  pointFeatures,
  type Scheme,
} from './layout/features'
import { HALO_WIDTH, LEAD, nameLook } from './layout/nameLook'
import { makeRoom, sureNames } from './layout/names'
import type { Place } from './places/places'
import { SelectedMarker } from './SelectedMarker'
import { SelectedName } from './SelectedName'

const HULL_SHADOW_OPACITY = 0.22

/** The side of a marker a name sits on, as the corner of the text that MapLibre pins there. */
const ANCHOR: Record<Side, string> = { above: 'bottom', below: 'top', left: 'right', right: 'left' }

const NOWHERE: Place[] = []
const NO_FADE = { ...NO_CHANGES, turn: 0 as const }
/** The layers that fade: two for each part, which take turns, and the dots under the markers. Not one layer with a
 *  `symbol-sort-key`: with that, markers blink whenever their tiles are laid out again. */
const TURNS = (['gone', 'fresh'] as const).flatMap((part) => ([0, 1] as const).map((of) => ({ of, part })))
const PARTS = (['==', '!='] as const).flatMap((isDot) => TURNS.map((turn) => ({ ...turn, isDot })))

const EMPTY: GeoJSON.FeatureCollection = { features: [], type: 'FeatureCollection' }
/** An empty layer over each part of the stack. Whatever is mounted, then or later, goes under the one of its part. Not a
 *  `background` one: Android adds a layer before its paint, and that one starts out black. */
const over = (part: string, kind?: MarkerKind) => `over-${part}${kind == null ? '' : `-${kind}`}`
const overKinds = (part: string, order: MarkerKind[]) => order.map((kind) => over(part, kind)).reverse()
const STACK = [
  ...overKinds('tint', HULL_ORDER),
  ...overKinds('outline', HULL_ORDER),
  over('open'),
  over('preview'),
  ...overKinds('name', LABEL_PRIORITY),
  over('dot'),
  ...overKinds('marker', MARKER_ORDER),
  over('clear'),
  over('sure'),
]

const NO_PADDING = expression(noPadding(Platform.OS))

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
  const waiting = fading?.stage === 'ready' || fading?.stage === 'moving'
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
  const open = selected == null ? undefined : markerZooms(selected, selected.key)

  const others = (property: string, band: string): FilterSpecification =>
    ['all', ['==', ['get', property], band], ['!=', ['get', 'key'], selected?.key ?? '']] as FilterSpecification

  /** Markers fading in are left to their own layer until they are in. */
  const steady = (property: string, band: string): FilterSpecification =>
    waiting
      ? (['all', others(property, band), ['!=', ['get', 'fresh'], turn]] as FilterSpecification)
      : others(property, band)

  /** An outline has a set of layers for good, and one for each part and turn that fades. */
  const hullParts = [
    { by: 'steady', duration: 0, opacity: 1 },
    ...(fading == null ? [] : TURNS.map(({ of, part }) => ({ ...opacityOf(fading, part, of), by: `${part}-${of}` }))),
  ]
  const drawnBy = (by: string, filter: FilterSpecification): FilterSpecification =>
    ['all', ['==', ['get', 'fades'], by], filter] as FilterSpecification

  // An outline under its own marker is a line nobody can place: it waits until it is larger, or the marker is gone.
  const bare = (band: string, { fullFrom }: Zooms): FilterSpecification =>
    ['all', others('band', band), showsBare(fullFrom)] as FilterSpecification

  const text = {
    'text-field': get('name'),
    'text-font': NAME_FONT,
    // One line, as the side of a name is chosen for.
    'text-max-width': 100,
  }
  const ink = (opacity: unknown) => ({
    'text-color': theme.label,
    'text-halo-color': theme.halo,
    'text-halo-width': HALO_WIDTH,
    'text-opacity': expression(opacity),
  })
  const icon = { ...again, 'icon-allow-overlap': true, 'icon-ignore-placement': true }
  // No room of its own around a marker: the name's gap is measured from its edge.
  const clear = { ...again, 'icon-allow-overlap': true, 'icon-padding': NO_PADDING }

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
            {plan.hulls.flatMap(({ band, kind, zooms }) =>
              hullParts.map(({ by, duration, opacity }) => (
                <Layer
                  beforeId={over('tint', kind)}
                  filter={drawnBy(by, others('band', band))}
                  id={`tint-${band}-${by}`}
                  key={`tint-${band}-${by}`}
                  paint={{
                    'fill-color': theme.hullTint,
                    'fill-opacity': expression(
                      onZoom(zooms, (z) => opacity * HULL_TINT_OPACITY * fade('tint', z, zooms)),
                    ),
                    'fill-opacity-transition': { delay: 0, duration },
                  }}
                  type="fill"
                />
              )),
            )}
            {plan.hulls.flatMap(({ band, kind, lone, zooms }) => {
              // An outline says which blocks belong together: around one spot it goes with its tint.
              const full = (z: number) => fade(lone ? 'tint' : 'outline', z, zooms)
              const line = (z: number) => full(z) + PREVIEW_OPACITY * fade('preview', z, zooms)
              const width = (z: number) => 1 + 0.25 * full(z)
              return hullParts.flatMap(({ by, duration, opacity }) => [
                // A source takes elements only: no `false` among its layers.
                ...(theme.shadow == null
                  ? []
                  : [
                      <Layer
                        beforeId={over('outline', kind)}
                        filter={drawnBy(by, bare(band, zooms))}
                        id={`outline-shadow-${band}-${by}`}
                        key={`outline-shadow-${band}-${by}`}
                        layout={{ 'line-join': 'bevel' }}
                        paint={{
                          'line-color': theme.shadow,
                          'line-opacity': expression(onZoom(zooms, (z) => opacity * HULL_SHADOW_OPACITY * full(z))),
                          'line-opacity-transition': { delay: 0, duration },
                          'line-width': expression(onZoom(zooms, (z) => width(z) + SHADOW_WIDTH)),
                        }}
                        type="line"
                      />,
                    ]),
                <Layer
                  beforeId={over('outline', kind)}
                  filter={drawnBy(by, bare(band, zooms))}
                  id={`outline-${band}-${by}`}
                  key={`outline-${band}-${by}`}
                  // Round corners look the same this thin, and cost a phone's graphics chip twice as much.
                  layout={{ 'line-join': 'bevel' }}
                  paint={{
                    'line-color': theme.hullOutline,
                    'line-opacity': expression(onZoom(zooms, (z) => opacity * line(z))),
                    'line-opacity-transition': { delay: 0, duration },
                    'line-width': expression(onZoom(zooms, width)),
                  }}
                  type="line"
                />,
              ])
            })}
          </GeoJSONSource>

          <GeoJSONSource data={openOutline(selected)} id="selected-hull">
            <Layer
              beforeId={over('open')}
              id="selected-tint"
              paint={{
                'fill-color': theme.hullTint,
                'fill-opacity': expression(
                  open == null ? 0 : onZoom(open, (z) => HULL_TINT_OPACITY * fade('tint', z, open)),
                ),
              }}
              type="fill"
            />
            <Layer
              beforeId={over('open')}
              filter={showsBare(open?.fullFrom ?? 0)}
              id="selected-outline"
              paint={{ 'line-color': primary, 'line-width': 2.5 }}
              type="line"
            />
          </GeoJSONSource>

          <GeoJSONSource data={points} id="points">
            {plan.previews.map(({ band, zooms }) => (
              <Layer
                beforeId={over('preview')}
                filter={['==', ['get', 'preview'], band]}
                id={`preview-${band}`}
                key={`preview-${band}`}
                paint={{
                  'circle-color': theme.hullOutline,
                  'circle-opacity': expression(onZoom(zooms, (z) => PREVIEW_OPACITY * fade('preview', z, zooms))),
                  'circle-radius': PREVIEW_DOT_SIZE / 2,
                }}
                type="circle"
                {...drawnRange({ fullFrom: zooms.previewFrom ?? 0, handover: zooms.fullFrom })}
              />
            ))}

            {plan.labels.flatMap(({ band, below, kind, zooms }) => {
              const size = NAME_SIZE[kind]
              const beside = (markerRadius({ key: '', kind, zooms }) + look.gap) / size + LEAD
              const layout = { ...text, 'symbol-sort-key': get('sort'), 'text-size': size }
              const paint = ink(onZoom(zooms, (z) => fade('label', z, zooms)))
              // From the middle of its fade: a name takes room at any opacity.
              const from = solidRange(zooms).minzoom
              if (zooms.handover == null) {
                return [
                  <Layer
                    beforeId={over('name', kind)}
                    filter={others('label', band)}
                    id={`name-${band}`}
                    key={`name-${band}`}
                    layout={{ ...layout, 'text-anchor': 'top', 'text-radial-offset': beside }}
                    minzoom={from}
                    paint={paint}
                    type="symbol"
                  />,
                ]
              }
              // Past its outline where that would run through the name, zoom by zoom.
              // The default inside the sum: adding to a missing value is an error, which `coalesce` does not catch.
              const start = (at: number) => ['+', LEAD, ['coalesce', ['get', `n${at}`], beside - LEAD]]
              return [
                ...(below.length === 0
                  ? []
                  : [
                      <Layer
                        beforeId={over('name', kind)}
                        filter={others('label', band)}
                        id={`name-${band}-below`}
                        key={`name-${band}-below`}
                        layout={{
                          ...layout,
                          'text-anchor': 'top',
                          'text-radial-offset': expression(
                            below.length === 1
                              ? start(below[0])
                              : [
                                  'step',
                                  ['zoom'],
                                  start(below[0]),
                                  ...below.slice(1).flatMap((at) => [toNative(at), start(at)]),
                                ],
                          ),
                        }}
                        maxzoom={toNative(below.at(-1)! + 1)}
                        minzoom={from}
                        paint={paint}
                        type="symbol"
                      />,
                    ]),
                // Its marker gone, the name takes the middle: below the marker's place can lie outside a small outline.
                <Layer
                  beforeId={over('name', kind)}
                  filter={others('label', band)}
                  id={`name-${band}`}
                  key={`name-${band}`}
                  layout={layout}
                  minzoom={toNative(zooms.handover)}
                  paint={paint}
                  type="symbol"
                />,
              ]
            })}

            {plan.dots.map(({ band, zooms }) => (
              <Layer
                beforeId={over('dot')}
                filter={steady('dot', band)}
                id={`dot-${band}`}
                key={`dot-${band}`}
                layout={{ ...icon, 'icon-image': `dot-${scheme}` }}
                paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
                type="symbol"
                {...drawnRange(zooms)}
              />
            ))}
            {plan.markers.map(({ band, kind, zooms }) => (
              <Layer
                beforeId={over('marker', kind)}
                filter={steady('marker', band)}
                id={`marker-${band}`}
                key={`marker-${band}`}
                layout={{ ...icon, 'icon-image': get('image') }}
                paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
                type="symbol"
                {...drawnRange(zooms)}
              />
            ))}

            {PARTS.map(({ isDot, of, part }) => {
              const id = `${part}-${of}${isDot === '==' ? '-dot' : ''}`
              const { duration, opacity } = opacityOf(fading, part, of)
              return (
                <Layer
                  beforeId={over('clear')}
                  filter={
                    [
                      'all',
                      ['==', ['get', part], of],
                      [isDot, ['get', 'fading'], `dot-${scheme}`],
                      ['!=', ['get', 'key'], selected?.key ?? ''],
                    ] as FilterSpecification
                  }
                  id={id}
                  key={id}
                  layout={{ ...icon, 'icon-image': get('fading') }}
                  paint={{ 'icon-opacity': opacity, 'icon-opacity-transition': { delay: 0, duration } }}
                  type="symbol"
                />
              )
            })}

            {/* Unseen copies keep names off the markers: an icon blocks names at any opacity, so the drawn ones ignore
            placement and these are in range only while their marker is solid. */}
            {plan.dots.map(({ band, zooms }) => (
              <Layer
                beforeId={over('clear')}
                filter={['==', ['get', 'dot'], band]}
                id={`clear-dot-${band}`}
                key={`clear-dot-${band}`}
                layout={{ ...clear, 'icon-image': `dot-${scheme}` }}
                paint={{ 'icon-opacity': 0 }}
                type="symbol"
                {...solidRange(zooms)}
              />
            ))}
            {plan.markers.map(({ band, zooms }) => (
              <Layer
                beforeId={over('clear')}
                filter={['==', ['get', 'marker'], band]}
                id={`clear-${band}`}
                key={`clear-${band}`}
                layout={{ ...clear, 'icon-image': get('image') }}
                paint={{ 'icon-opacity': 0 }}
                type="symbol"
                {...solidRange(zooms)}
              />
            ))}
          </GeoJSONSource>

          {selected != null && ring != null && (
            <SelectedMarker again={ringAgain} beforeId={over('clear')} place={selected} ring={ring} />
          )}

          <GeoJSONSource data={sure} id="sure">
            {plan.sure.map((at) => (
              <Layer
                beforeId={over('sure')}
                filter={['all', ['==', ['get', 'zoom'], at], ['!=', ['get', 'key'], selected?.key ?? '']]}
                id={`sure-${at}`}
                key={`sure-${at}`}
                layout={{
                  ...text,
                  'text-allow-overlap': true,
                  'text-anchor': get('anchor'),
                  'text-radial-offset': get('start'),
                  'text-size': get('size'),
                }}
                maxzoom={toNative(at + 1)}
                minzoom={toNative(at)}
                paint={ink(1)}
                type="symbol"
              />
            ))}
          </GeoJSONSource>

          {selected != null && (
            <SelectedName look={{ ...look, selected: selected.key }} place={selected} text={text} theme={theme} />
          )}
        </>
      )}
    </>
  )
}

/** Holds for an outline before its marker is in full view, and from its `bare` zoom on. A filter sees whole zooms. */
const showsBare = (fullFrom: number) =>
  [
    'any',
    ['<', ['zoom'], toNative(fullFrom)],
    ['>=', ['zoom'], ['-', ['coalesce', ['get', 'bare'], 0], 1]],
  ] as unknown as FilterSpecification

/** Everything drawn that depends only on the places and the scheme: a selection costs no new layout. */
function layout(places: Place[], scheme: Scheme) {
  const look = { ...nameLook(scheme), scheme }
  return {
    look,
    names: sureNames(places, look),
    plan: layerPlan(places),
  }
}

/** The names that always show, each on its side. */
const sureFeatures = (places: Place[], names: ReturnType<typeof sureNames>): GeoJSON.FeatureCollection => ({
  features: places
    .filter(({ key }) => names.has(key))
    .map((place) => {
      const { side, start, zoom } = names.get(place.key)!
      return {
        geometry: { coordinates: place.at, type: 'Point' },
        properties: {
          anchor: ANCHOR[side],
          key: place.key,
          name: place.name,
          size: NAME_SIZE[place.kind],
          start: start / NAME_SIZE[place.kind] + (side === 'left' || side === 'right' ? 0 : LEAD),
          zoom,
        },
        type: 'Feature',
      }
    }),
  type: 'FeatureCollection',
})

/** The open area's or sector's outline, or nothing. */
const openOutline = (place?: Place): GeoJSON.FeatureCollection => ({
  features:
    place?.hull == null
      ? []
      : [
          {
            geometry: { coordinates: [place.hull], type: 'Polygon' },
            properties: { bare: bareFrom(place, markerZooms(place, place.key)) },
            type: 'Feature',
          },
        ],
  type: 'FeatureCollection',
})
