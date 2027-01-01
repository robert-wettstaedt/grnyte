import { fade } from '@grnyte/shared/map/markers/fade'
import { PREVIEW_DOT_SIZE, PREVIEW_OPACITY, type MapTheme } from '@grnyte/shared/map/markers/look'
import { Platform } from 'react-native'
import { opacityOf, TURNS, type Fading } from '../fading/stages'
import { drawnRange, expression, filterOf, get, noPadding, onZoom, solidRange, steadyIn } from '../layout/bands'
import type { FadingBands, LayerPlan, Scheme } from '../layout/features'
import { over } from './stack'
import { StillLayer } from './StillLayer'

/** Lays the tiles out again whenever it changes, and nothing else: a point ignores its spacing. MapLibre lays a source
 *  out as a whole, so one layer without a zoom range takes it. */
interface Again {
  'symbol-spacing': number
}

const icon = { 'icon-allow-overlap': true, 'icon-ignore-placement': true }
// No room of its own around a marker: the name's gap is measured from its edge.
const clear = { 'icon-allow-overlap': true, 'icon-padding': expression(noPadding(Platform.OS)) }

/** A block before its marker shows. */
export const previewLayers = ({ previews }: LayerPlan, { theme }: { theme: MapTheme }) =>
  previews.map(({ band, zooms }) => (
    <StillLayer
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
  ))

/** The dots under the markers. */
const PARTS = (['==', '!='] as const).flatMap((isDot) =>
  TURNS.map((turn) => ({ ...turn, id: `${turn.part}-${turn.of}${isDot === '==' ? '-dot' : ''}`, isDot })),
)

const dotId = (band: string) => `dot-${band}`
const markerId = (band: string) => `marker-${band}`

interface MarkerLook {
  again: Again
  bands: FadingBands
  fading: Fading
  scheme: Scheme
}

/** Every marker, then those that fade. The open one stays under its ring: taken out, it is gone until the ring is in.
 *  A band that fades leaves its new markers out for good: after the fade the data marks none. */
export function markerLayers({ dots, markers }: LayerPlan, { again, bands, fading, scheme }: MarkerLook) {
  const steady = (property: 'dot' | 'marker', band: string) =>
    steadyIn(property, band, bands[property].has(band) ? fading.turn : undefined)
  return [
    ...dots.map(({ band, zooms }) => (
      <StillLayer
        beforeId={over('dot')}
        filter={steady('dot', band)}
        id={dotId(band)}
        key={dotId(band)}
        layout={{ ...icon, 'icon-image': `dot-${scheme}` }}
        paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
        type="symbol"
        {...drawnRange(zooms)}
      />
    )),
    ...markers.map(({ band, kind, zooms }) => (
      <StillLayer
        beforeId={over('marker', kind)}
        filter={steady('marker', band)}
        id={markerId(band)}
        key={markerId(band)}
        layout={{ ...icon, 'icon-image': get('image') }}
        paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
        type="symbol"
        {...drawnRange(zooms)}
      />
    )),
    ...PARTS.map(({ id, isDot, of, part }, i) => {
      const { duration, opacity } = opacityOf(fading, part, of)
      return (
        <StillLayer
          beforeId={over('clear')}
          filter={filterOf(['all', ['==', ['get', part], of], [isDot, ['get', 'fading'], `dot-${scheme}`]])}
          id={id}
          key={id}
          layout={{ ...icon, ...(i === 0 && again), 'icon-image': get('fading') }}
          paint={{ 'icon-opacity': opacity, 'icon-opacity-transition': { delay: 0, duration } }}
          type="symbol"
        />
      )
    }),
  ]
}

/** Unseen copies keep names off the markers: an icon blocks names at any opacity, so the drawn ones ignore placement and
 *  these are in range only while their marker is solid. */
export const clearLayers = ({ dots, markers }: LayerPlan, { scheme }: Pick<MarkerLook, 'scheme'>) => [
  ...dots.map(({ band, zooms }) => (
    <StillLayer
      beforeId={over('clear')}
      filter={['==', ['get', 'dot'], band]}
      id={`clear-dot-${band}`}
      key={`clear-dot-${band}`}
      layout={{ ...clear, 'icon-image': `dot-${scheme}` }}
      paint={{ 'icon-opacity': 0 }}
      type="symbol"
      {...solidRange(zooms)}
    />
  )),
  ...markers.map(({ band, zooms }) => (
    <StillLayer
      beforeId={over('clear')}
      filter={['==', ['get', 'marker'], band]}
      id={`clear-${band}`}
      key={`clear-${band}`}
      layout={{ ...clear, 'icon-image': get('image') }}
      paint={{ 'icon-opacity': 0 }}
      type="symbol"
      {...solidRange(zooms)}
    />
  )),
]
