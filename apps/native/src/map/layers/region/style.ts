import { mapLayerKey, type MapLayer } from '@grnyte/shared/map/layers/stored'
import { layerTemplate } from '@grnyte/shared/map/layers/tileUrl'
import type { RasterLayerSpecification, RasterSourceSpecification } from '@maplibre/maplibre-gl-style-spec'
import { toNative } from '../../markers/layout/bands'

/** The deepest zoom MapLibre asks a source for. */
const DEEPEST = 22

/** By place, not by address: an id ends up in MapLibre's log lines, and an address can hold an access key. */
const idOf = (index: number) => `region-${index}`

export interface SwitchedLayer {
  /** What a switch of the layers sheet acts on. */
  key: string
  layer: RasterLayerSpecification
}

/** Region layers as raster layers of the map's style, bottom to top. */
export const regionStyleLayers = (layers: MapLayer[]): SwitchedLayer[] =>
  layers.map((stored, index) => ({
    key: mapLayerKey(stored),
    layer: {
      id: idOf(index),
      paint: { 'raster-fade-duration': 0, 'raster-opacity': stored.opacity ?? 1 },
      source: idOf(index),
      type: 'raster',
      ...(stored.minZoom != null && { minzoom: Math.max(0, toNative(stored.minZoom)) }),
    },
  }))

/** Their sources. In the style because MapLibre's `RasterSource` component takes no `bounds`. Without the stored
 *  `attributions`: a source's are rendered as HTML, and region admins write them. */
export const regionSources = (layers: MapLayer[]): Record<string, RasterSourceSpecification> =>
  Object.fromEntries(
    layers.map((layer, index) => [
      idOf(index),
      {
        // Phones refuse plain http, which the web leaves the browser to upgrade.
        tiles: [layerTemplate(layer).replace(/^http:/, 'https:')],
        tileSize: 256,
        type: 'raster',
        ...(layer.bounds != null && { bounds: layer.bounds }),
        ...(layer.maxZoom != null && { maxzoom: Math.min(layer.maxZoom, DEEPEST) }),
        // Tiles count zooms as stored. Without it a failed tile sends MapLibre through every wider one.
        ...(layer.minZoom != null && {
          minzoom: Math.min(Math.floor(layer.minZoom), layer.maxZoom ?? DEEPEST, DEEPEST),
        }),
      },
    ]),
  )
