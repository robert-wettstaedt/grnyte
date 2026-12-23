import { fade } from '@grnyte/shared/map/markers/fade'
import {
  HULL_TINT_OPACITY,
  MAP_THEMES,
  PREVIEW_DOT_SIZE,
  PREVIEW_OPACITY,
  SHADOW_WIDTH,
} from '@grnyte/shared/map/markers/look'
import type { Side } from '@grnyte/shared/map/markers/names'
import { markerRadius, markerZooms } from '@grnyte/shared/map/markers/tap'
import type { FilterSpecification } from '@maplibre/maplibre-gl-style-spec'
import { GeoJSONSource, Images, Layer } from '@maplibre/maplibre-react-native'
import { Fragment, useMemo } from 'react'
import { Platform } from 'react-native'
import { NAME_FONT } from '../glyphs'
import { markerImage } from './images/images'
import { useMarkerImages } from './images/useMarkerImages'
import { useSettled } from './images/useSettled'
import { drawnRange, expression, get, noPadding, onZoom, solidRange, toNative } from './layout/bands'
import { hullFeatures, imageOf, layerPlan, NAME_SIZE, pointFeatures, type Scheme } from './layout/features'
import { HALO_WIDTH, LEAD, nameLook } from './layout/nameLook'
import { sureNames } from './layout/names'
import type { Place } from './places/places'
import { SelectedMarker } from './SelectedMarker'
import { SelectedName } from './SelectedName'

const HULL_SHADOW_OPACITY = 0.22

/** The side of a marker a name sits on, as the corner of the text that MapLibre pins there. */
const ANCHOR: Record<Side, string> = { above: 'bottom', below: 'top', left: 'right', right: 'left' }

const NO_PADDING = expression(noPadding(Platform.OS))

interface Props {
  places: Place[]
  primary: string
  scheme: Scheme
  selected?: Place
  /** Where the map rests, as the shared rules count it. */
  zoom: number
}

/** Areas, sectors, blocks and parking spots on a `BaseMap`, by the `map/markers` spec. Mount it afresh
 *  for another scheme: every image and layer of the old one goes with its style. */
export function MarkerLayers({ places, primary, scheme, selected, zoom }: Props) {
  const theme = MAP_THEMES[scheme]
  // By hand: the compiler holds none of these, and a large region takes half a second to lay out.
  const { hulls, look, plan, points, sure } = useMemo(() => layout(places, scheme), [places, scheme])
  const groups = useMarkerImages(places, scheme, zoom)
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
      {/* Layers mounted later land on top of the others, whatever their place in the tree, so a new set starts
          afresh. The images stay: one put back would be a placeholder again, with no layout after it.
          After the first images: a marker laid out on its placeholder is a speck until the next layout. */}
      {settled > 0 && (
        <Fragment key={JSON.stringify(plan)}>
          <GeoJSONSource data={hulls} id="hulls">
            {plan.hulls.map(({ band, zooms }) => (
              <Layer
                filter={others('band', band)}
                id={`tint-${band}`}
                key={`tint-${band}`}
                paint={{
                  'fill-color': theme.hullTint,
                  'fill-opacity': expression(onZoom(zooms, (z) => HULL_TINT_OPACITY * fade('tint', z, zooms))),
                }}
                type="fill"
              />
            ))}
            {plan.hulls.flatMap(({ band, lone, zooms }) => {
              // An outline says which blocks belong together: around one spot it goes with its tint.
              const full = (z: number) => fade(lone ? 'tint' : 'outline', z, zooms)
              const line = (z: number) => full(z) + PREVIEW_OPACITY * fade('preview', z, zooms)
              const width = (z: number) => 1 + 0.25 * full(z)
              return [
                // A source takes elements only: no `false` among its layers.
                ...(theme.shadow == null
                  ? []
                  : [
                      <Layer
                        filter={others('band', band)}
                        id={`outline-shadow-${band}`}
                        key={`outline-shadow-${band}`}
                        layout={{ 'line-join': 'bevel' }}
                        paint={{
                          'line-color': theme.shadow,
                          'line-opacity': expression(onZoom(zooms, (z) => HULL_SHADOW_OPACITY * full(z))),
                          'line-width': expression(onZoom(zooms, (z) => width(z) + SHADOW_WIDTH)),
                        }}
                        type="line"
                      />,
                    ]),
                <Layer
                  filter={others('band', band)}
                  id={`outline-${band}`}
                  key={`outline-${band}`}
                  // Round corners look the same this thin, and cost a phone's graphics chip twice as much.
                  layout={{ 'line-join': 'bevel' }}
                  paint={{
                    'line-color': theme.hullOutline,
                    'line-opacity': expression(onZoom(zooms, line)),
                    'line-width': expression(onZoom(zooms, width)),
                  }}
                  type="line"
                />,
              ]
            })}
          </GeoJSONSource>

          {/* Always here, so that an open outline stays under the markers. */}
          <GeoJSONSource data={openOutline(selected)} id="selected-hull">
            <Layer
              id="selected-tint"
              paint={{
                'fill-color': theme.hullTint,
                'fill-opacity': expression(
                  open == null ? 0 : onZoom(open, (z) => HULL_TINT_OPACITY * fade('tint', z, open)),
                ),
              }}
              type="fill"
            />
            <Layer id="selected-outline" paint={{ 'line-color': primary, 'line-width': 2.5 }} type="line" />
          </GeoJSONSource>

          <GeoJSONSource data={points} id="points">
            {plan.previews.map(({ band, zooms }) => (
              <Layer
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
                filter={others('dot', band)}
                id={`dot-${band}`}
                key={`dot-${band}`}
                layout={{ ...icon, 'icon-image': `dot-${scheme}` }}
                paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
                type="symbol"
                {...drawnRange(zooms)}
              />
            ))}
            {plan.markers.map(({ band, zooms }) => (
              <Layer
                filter={others('marker', band)}
                id={`marker-${band}`}
                key={`marker-${band}`}
                layout={{ ...icon, 'icon-image': get('image') }}
                paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
                type="symbol"
                {...drawnRange(zooms)}
              />
            ))}

            {/* Unseen copies keep names off the markers: an icon blocks names at any opacity, so the drawn ones ignore
            placement and these are in range only while their marker is solid. */}
            {plan.dots.map(({ band, zooms }) => (
              <Layer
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

          {/* Mounted with a tap, so told where to go: under the names that always show. */}
          {selected != null && ring != null && (
            <SelectedMarker
              again={ringAgain}
              place={selected}
              ring={ring}
              under={plan.sure.length > 0 ? `sure-${plan.sure[0]}` : undefined}
            />
          )}

          <GeoJSONSource data={sure} id="sure">
            {plan.sure.map((at) => (
              <Layer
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
        </Fragment>
      )}
    </>
  )
}

/** Everything drawn that depends only on the places and the scheme. A selection changes none of it, so a tap costs
 *  no new layout: the other names do not make room for the selected one. */
function layout(places: Place[], scheme: Scheme) {
  const look = { ...nameLook(scheme), scheme }
  const names = sureNames(places, look)
  const sure: GeoJSON.FeatureCollection = {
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
  }
  return { hulls: hullFeatures(places), look, plan: layerPlan(places), points: pointFeatures(places, look), sure }
}

/** The open area's or sector's outline, or nothing. */
const openOutline = (place?: Place): GeoJSON.FeatureCollection => ({
  features:
    place?.hull == null
      ? []
      : [{ geometry: { coordinates: [place.hull], type: 'Polygon' }, properties: {}, type: 'Feature' }],
  type: 'FeatureCollection',
})
