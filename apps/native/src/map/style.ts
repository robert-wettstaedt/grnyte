import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import type { StyleSpecification } from '@maplibre/maplibre-react-native'
import { OSM } from './layers/entries'
import { regionSources, regionStyleLayers, type SwitchedLayer } from './layers/region/style'

/** The reader's position, as on the web map. */
export const POSITION = { dot: '#3b82f6', edge: '#ffffff', stale: '#9ca3af' }

/** What shows where no tile has arrived: OSM's land colour, and in dark a surface a step above black. */
export const EMPTY = { dark: '#1e293b', light: '#f2efe9' }

// The web's `invert(1) hue-rotate(180deg) saturate(0.4) brightness(0.9) contrast(0.95)` as raster paint.
const DARK_PAINT = {
  'raster-brightness-max': 0,
  'raster-brightness-min': 0.9,
  'raster-contrast': -0.05,
  'raster-hue-rotate': 180,
  'raster-saturation': -0.6,
}

interface StyleParts {
  /** For the names of markers; a map without them needs none. */
  glyphs?: string
  /** Keys of the layers that start hidden. */
  hidden?: ReadonlySet<string>
  regionLayers?: MapLayer[]
}

/** The style's layers that the layers sheet switches, bottom to top. */
export const switchedLayers = (dark: boolean, regionLayers: MapLayer[]): SwitchedLayer[] => [
  { key: OSM, layer: { id: 'osm', source: 'osm', type: 'raster', ...(dark && { paint: DARK_PAINT }) } },
  ...regionStyleLayers(regionLayers),
]

/** The base map every grnyte map draws on, with the region layers over it. Credits are drawn by what
 *  shows the map (`CreditText`) and the credits sheet, never from a source. */
export function baseStyle(dark: boolean, { glyphs, hidden, regionLayers = [] }: StyleParts = {}): StyleSpecification {
  return {
    ...(glyphs != null && { glyphs }),
    layers: [
      { id: 'empty', paint: { 'background-color': dark ? EMPTY.dark : EMPTY.light }, type: 'background' },
      ...switchedLayers(dark, regionLayers).map(({ key, layer }) =>
        hidden?.has(key) ? { ...layer, layout: { visibility: 'none' as const } } : layer,
      ),
    ],
    sources: {
      osm: { maxzoom: 19, tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, type: 'raster' },
      ...regionSources(regionLayers),
    },
    version: 8,
  }
}
