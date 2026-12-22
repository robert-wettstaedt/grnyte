import type { StyleSpecification } from '@maplibre/maplibre-react-native'

/** What shows where no tile has arrived: OSM's land colour, and in dark a surface a step above black. */
const EMPTY = { dark: '#1e293b', light: '#f2efe9' }

// The web's `invert(1) hue-rotate(180deg) saturate(0.4) brightness(0.9) contrast(0.95)` as raster paint.
const DARK_PAINT = {
  'raster-brightness-max': 0,
  'raster-brightness-min': 0.9,
  'raster-contrast': -0.05,
  'raster-hue-rotate': 180,
  'raster-saturation': -0.6,
}

/** The base map every grnyte map draws on. The OSM credit is drawn by `BaseMap`, never from the source. */
export function baseStyle(dark: boolean, glyphs?: string): StyleSpecification {
  return {
    // For the names of markers; a map without them needs none.
    ...(glyphs != null && { glyphs }),
    layers: [
      { id: 'empty', paint: { 'background-color': dark ? EMPTY.dark : EMPTY.light }, type: 'background' },
      { id: 'osm', source: 'osm', type: 'raster', ...(dark && { paint: DARK_PAINT }) },
    ],
    sources: {
      osm: { maxzoom: 19, tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, type: 'raster' },
    },
    version: 8,
  }
}
