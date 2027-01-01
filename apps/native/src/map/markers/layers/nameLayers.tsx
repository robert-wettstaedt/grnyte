import { fade } from '@grnyte/shared/map/markers/fade'
import type { MapTheme } from '@grnyte/shared/map/markers/look'
import type { Side } from '@grnyte/shared/map/markers/names'
import { markerRadius } from '@grnyte/shared/map/markers/tap'
import { NAME_FONT } from '../../glyphs'
import { expression, get, onZoom, openAmong, othersIn, solidRange, toNative, without, type Open } from '../layout/bands'
import { belowFilter, NAME_SIZE, type LayerPlan } from '../layout/features'
import { HALO_WIDTH, LEAD } from '../layout/nameLook'
import type { sureNames } from '../layout/names'
import type { Place } from '../places/places'
import { over } from './stack'
import { StillLayer } from './StillLayer'

/** The side of a marker a name sits on, as the corner of the text that MapLibre pins there. */
const ANCHOR: Record<Side, string> = { above: 'bottom', below: 'top', left: 'right', right: 'left' }

export const text = {
  'text-field': get('name'),
  'text-font': NAME_FONT,
  // One line, as the side of a name is chosen for.
  'text-max-width': 100,
}

export const ink = (theme: MapTheme, opacity: unknown) => ({
  'text-color': theme.label,
  'text-halo-color': theme.halo,
  'text-halo-width': HALO_WIDTH,
  'text-opacity': expression(opacity),
})

const nameId = (band: string) => `name-${band}`
const belowId = (band: string) => `name-${band}-below`
const sureId = (zoom: number) => `sure-${zoom}`
/** One layer for each open place: a name that stays while it gives way is no new symbol, which would fade in. */
export const selectedNameId = (key: string) => `selected-name-${key}`

/** The ids of the layers that draw names, for asking the map which name lies under a finger. */
export const nameLayerIds = (plan: LayerPlan, open?: string): string[] => [
  ...plan.labels.flatMap(({ band, below }) => [...(below.length > 0 ? [belowId(band)] : []), nameId(band)]),
  ...plan.sure.map(sureId),
  ...(open == null ? [] : [selectedNameId(open)]),
]

interface NameLayerLook {
  gap: number
  open?: Open
  theme: MapTheme
}

/** The names that give way to others, each kind under the one before it. */
export const nameLayers = ({ labels }: LayerPlan, { gap, open, theme }: NameLayerLook) =>
  labels.flatMap(({ band, below, kind, zooms }) => {
    const size = NAME_SIZE[kind]
    const beside = (markerRadius({ key: '', kind, zooms }) + gap) / size
    const layout = { ...text, 'symbol-sort-key': get('sort'), 'text-size': size }
    const paint = ink(
      theme,
      onZoom(zooms, (z) => fade('label', z, zooms)),
    )
    // From the middle of its fade: a name takes room at any opacity.
    const from = solidRange(zooms).minzoom
    const others = othersIn('label', band, open)
    if (zooms.handover == null) {
      return [
        <StillLayer
          beforeId={over('name', kind)}
          filter={others}
          id={nameId(band)}
          key={nameId(band)}
          layout={{ ...layout, 'text-anchor': 'top', 'text-radial-offset': beside + LEAD }}
          minzoom={from}
          paint={paint}
          type="symbol"
        />,
      ]
    }
    return [
      ...(below.length === 0
        ? []
        : [
            <StillLayer
              beforeId={over('name', kind)}
              filter={without(openAmong('label', band, open), belowFilter(band, below))}
              id={belowId(band)}
              key={belowId(band)}
              layout={{
                ...layout,
                'text-anchor': 'top',
                // The default inside the sum: adding to a missing value is an error, which `coalesce` does not catch.
                'text-radial-offset': expression(['+', LEAD, ['coalesce', ['get', 'start'], beside]]),
              }}
              maxzoom={toNative(below.at(-1)! + 1)}
              minzoom={from}
              paint={paint}
              type="symbol"
            />,
          ]),
      // Its marker gone, the name takes the middle: below the marker's place can lie outside a small outline.
      <StillLayer
        beforeId={over('name', kind)}
        filter={others}
        id={nameId(band)}
        key={nameId(band)}
        layout={layout}
        minzoom={toNative(zooms.handover)}
        paint={paint}
        type="symbol"
      />,
    ]
  })

/** The names that always show, whatever they cover. */
export const sureLayers = ({ sure }: LayerPlan, { open, theme }: Omit<NameLayerLook, 'gap'>) =>
  sure.map((at) => (
    <StillLayer
      beforeId={over('sure')}
      filter={without(open?.key, ['==', ['get', 'zoom'], at])}
      id={sureId(at)}
      key={sureId(at)}
      layout={{
        ...text,
        'text-allow-overlap': true,
        'text-anchor': get('anchor'),
        'text-radial-offset': get('start'),
        'text-size': get('size'),
      }}
      maxzoom={toNative(at + 1)}
      minzoom={toNative(at)}
      paint={ink(theme, 1)}
      type="symbol"
    />
  ))

/** The names that always show, each on its side. */
export const sureFeatures = (places: Place[], names: ReturnType<typeof sureNames>): GeoJSON.FeatureCollection => ({
  features: places
    .filter(({ key }) => names.has(key))
    .map((place) => {
      const { hang, side, start: beside, zoom } = names.get(place.key)!
      const { at, start } = hang ?? { at: place.at, start: beside }
      return {
        geometry: { coordinates: at, type: 'Point' },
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
