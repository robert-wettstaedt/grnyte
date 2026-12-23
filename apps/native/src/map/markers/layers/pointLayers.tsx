import { fade } from '@grnyte/shared/map/markers/fade'
import { PREVIEW_DOT_SIZE, PREVIEW_OPACITY, type MapTheme } from '@grnyte/shared/map/markers/look'
import { Layer } from '@maplibre/maplibre-react-native'
import { Platform } from 'react-native'
import { isWaiting, opacityOf, TURNS, type Fading } from '../fading/stages'
import {
  drawnRange,
  expression,
  get,
  noPadding,
  onZoom,
  openAmong,
  othersIn,
  solidRange,
  without,
  type Open,
} from '../layout/bands'
import type { LayerPlan, Scheme } from '../layout/features'
import { over } from './stack'

/** Lays the tiles out again whenever it changes, and nothing else: a point ignores its spacing. */
interface Again {
  'symbol-spacing': number
}

const icon = { 'icon-allow-overlap': true, 'icon-ignore-placement': true }
// No room of its own around a marker: the name's gap is measured from its edge.
const clear = { 'icon-allow-overlap': true, 'icon-padding': expression(noPadding(Platform.OS)) }

/** A block before its marker shows. */
export const previewLayers = ({ previews }: LayerPlan, { theme }: { theme: MapTheme }) =>
  previews.map(({ band, zooms }) => (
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
  ))

/** The dots under the markers. */
const PARTS = (['==', '!='] as const).flatMap((isDot) => TURNS.map((turn) => ({ ...turn, isDot })))

interface MarkerLook {
  again: Again
  fading: Fading
  open?: Open
  scheme: Scheme
}

/** Every marker but the open one, then those that fade. */
export function markerLayers({ dots, markers }: LayerPlan, { again, fading, open, scheme }: MarkerLook) {
  /** Markers fading in are left to their own layer until they are in. */
  const steady = (property: 'dot' | 'marker', band: string) =>
    isWaiting(fading)
      ? without(openAmong(property, band, open), [
          'all',
          ['==', ['get', property], band],
          ['!=', ['get', 'fresh'], fading.turn],
        ])
      : othersIn(property, band, open)
  return [
    ...dots.map(({ band, zooms }) => (
      <Layer
        beforeId={over('dot')}
        filter={steady('dot', band)}
        id={`dot-${band}`}
        key={`dot-${band}`}
        layout={{ ...icon, ...again, 'icon-image': `dot-${scheme}` }}
        paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
        type="symbol"
        {...drawnRange(zooms)}
      />
    )),
    ...markers.map(({ band, kind, zooms }) => (
      <Layer
        beforeId={over('marker', kind)}
        filter={steady('marker', band)}
        id={`marker-${band}`}
        key={`marker-${band}`}
        layout={{ ...icon, ...again, 'icon-image': get('image') }}
        paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
        type="symbol"
        {...drawnRange(zooms)}
      />
    )),
    ...PARTS.map(({ isDot, of, part }) => {
      const id = `${part}-${of}${isDot === '==' ? '-dot' : ''}`
      const { duration, opacity } = opacityOf(fading, part, of)
      return (
        <Layer
          beforeId={over('clear')}
          filter={without(open?.key, ['all', ['==', ['get', part], of], [isDot, ['get', 'fading'], `dot-${scheme}`]])}
          id={id}
          key={id}
          layout={{ ...icon, ...again, 'icon-image': get('fading') }}
          paint={{ 'icon-opacity': opacity, 'icon-opacity-transition': { delay: 0, duration } }}
          type="symbol"
        />
      )
    }),
  ]
}

/** Unseen copies keep names off the markers: an icon blocks names at any opacity, so the drawn ones ignore placement and
 *  these are in range only while their marker is solid. */
export const clearLayers = ({ dots, markers }: LayerPlan, { again, scheme }: Pick<MarkerLook, 'again' | 'scheme'>) => [
  ...dots.map(({ band, zooms }) => (
    <Layer
      beforeId={over('clear')}
      filter={['==', ['get', 'dot'], band]}
      id={`clear-dot-${band}`}
      key={`clear-dot-${band}`}
      layout={{ ...clear, ...again, 'icon-image': `dot-${scheme}` }}
      paint={{ 'icon-opacity': 0 }}
      type="symbol"
      {...solidRange(zooms)}
    />
  )),
  ...markers.map(({ band, zooms }) => (
    <Layer
      beforeId={over('clear')}
      filter={['==', ['get', 'marker'], band]}
      id={`clear-${band}`}
      key={`clear-${band}`}
      layout={{ ...clear, ...again, 'icon-image': get('image') }}
      paint={{ 'icon-opacity': 0 }}
      type="symbol"
      {...solidRange(zooms)}
    />
  )),
]
