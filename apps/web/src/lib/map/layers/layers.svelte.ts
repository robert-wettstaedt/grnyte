import type { IconName } from '$lib/components/display/visual/Icon/icons'
import { mapLayerKey, type MapLayer } from '$lib/entities/membership/region/settings/settings'
import { decodePath } from '@grnyte/shared/geo/polyline'
import { bboxTileUrl, layerTemplate } from '@grnyte/shared/map/layers/tileUrl'
import { BLOCK_ZOOM } from '@grnyte/shared/map/tiers'
import { intersects } from 'ol/extent.js'
import Feature, { type FeatureLike } from 'ol/Feature.js'
import { LineString } from 'ol/geom'
import Point from 'ol/geom/Point.js'
import { Tile as TileLayer, Vector as VectorLayer } from 'ol/layer.js'
import type BaseLayer from 'ol/layer/Base.js'
import { fromLonLat, transformExtent } from 'ol/proj.js'
import { Vector as VectorSource } from 'ol/source.js'
import ImageTile from 'ol/source/ImageTile.js'
import { Stroke, Style } from 'ol/style.js'
import { createXYZ } from 'ol/tilegrid.js'
// APPROACH_COLOR is defined in `./tiles` and imported back, never the other way round. A constant
// this module shares with a non-OpenLayers renderer must not live here: `ol` lists `proj.js` under
// `sideEffects` in its package.json, so no bundler may drop it, and importing one string from this
// module would pull the whole library into StaticMap and so into every feed card.
import type { Coords } from '../base/map'
import { MARKERS_LAYER_KEY, OSM_LAYER_KEY, type LayerEntry, type LayerView } from '../base/types'
import { parkingMarker, pointFeature } from '../markers/layers'
import { markerStyle, type MapMarker } from '../markers/styles'
import { isDark, primaryColor } from '../markers/theme'
import { APPROACH_COLOR } from './tiles'

/**
 * The toggle rows for the layers sheet, one per distinct `layerKey`. The marker layers share
 * one key and so collapse into a single row; two overlays that merely share a NAME do not.
 */
export function buildLayerEntries(layers: BaseLayer[], view: LayerView): LayerEntry[] {
  const entries: LayerEntry[] = []
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- local dedupe, not reactive state
  const seen = new Set<string>()

  for (const layer of layers) {
    const key = layer.get('layerKey') as string | undefined

    if (key == null || seen.has(key)) {
      continue
    }

    seen.add(key)
    entries.push({
      icon: layerIcon(key),
      inView: key === MARKERS_LAYER_KEY || drawsIn(layer, view),
      key,
      label: layer.get('layerName') as string,
      visible: layer.getVisible(),
    })
  }

  return entries
}

export function buildPathFeatures(uniqueLineStrings: string[]): Feature[] {
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- local dedupe, not reactive state
  return [...new Set(uniqueLineStrings)].map((encoded) => {
    const coordinates = decodePath(encoded).map(([lat, long]) => fromLonLat([long, lat]))
    return new Feature({ geometry: new LineString(coordinates) })
  })
}

/** The parking marker at every zoom, for a map that shows one area. */
const parkingStyle = (feature: FeatureLike) =>
  markerStyle(feature.get('marker') as MapMarker, { dark: isDark(), primary: primaryColor(), zoom: BLOCK_ZOOM })

/** A path being drawn (parking → area), from `[lat, lng]` points: a marker at the
 *  start (the parking) plus a dashed primary line once there's a waypoint. */
export function createDrawnPathLayer(latLngs: [number, number][]): VectorLayer {
  const coords = latLngs.map(([lat, lng]) => fromLonLat([lng, lat]))
  const [[lat, long]] = latLngs

  const features: Feature[] = [pointFeature(parkingMarker({ lat, long }))]
  if (coords.length >= 2) {
    features.push(new Feature(new LineString(coords)))
  }

  const strokeStyle = new Style({
    stroke: new Stroke({ color: primaryColor(), lineCap: 'round', lineDash: [2, 9], lineJoin: 'round', width: 4 }),
  })
  return new VectorLayer({
    source: new VectorSource({ features }),
    style: (feature) => (feature.getGeometry() instanceof Point ? parkingStyle(feature) : strokeStyle),
    // Above every marker: a new spot close to the blocks would vanish under them.
    zIndex: 4,
  })
}

export function createParkingLayer(spots: Coords[]): VectorLayer {
  return new VectorLayer({
    source: new VectorSource({ features: spots.map((spot) => pointFeature(parkingMarker(spot))) }),
    style: parkingStyle,
    // Above the path layer, so the approach line never crosses over the marker.
    zIndex: 1,
  })
}

export function createPathLayer(minZoom = BLOCK_ZOOM): VectorLayer {
  const layer = new VectorLayer({
    minZoom,
    source: new VectorSource(),
    style: new Style({
      stroke: new Stroke({ color: APPROACH_COLOR, width: 2 }),
    }),
  })
  return layer
}

export function createRegionLayers(regionLayers: MapLayer[]): TileLayer[] {
  return regionLayers.map((regionLayer) => {
    // A grid that ends at `maxZoom` makes OL enlarge that zoom's tiles instead of requesting more.
    const tileGrid = regionLayer.maxZoom == null ? undefined : createXYZ({ maxZoom: regionLayer.maxZoom })
    const template = layerTemplate(regionLayer)

    return new TileLayer({
      extent: regionLayer.bounds == null ? undefined : transformExtent(regionLayer.bounds, 'EPSG:4326', 'EPSG:3857'),
      minZoom: regionLayer.minZoom ?? undefined,
      opacity: regionLayer.opacity ?? undefined,
      properties: { layerKey: mapLayerKey(regionLayer), layerName: regionLayer.name },
      // No `attributions`: OL renders them as HTML and region admins write them (XSS).
      source: new ImageTile({
        loader: (z, x, y) => loadWithoutCors(bboxTileUrl(template, z, x, y)),
        tileGrid,
        transition: 0,
      }),
    })
  })
}

/** `minZoom` is exclusive, as OL draws it. The toggle is ignored: a switched-off layer sorts by place. */
function drawsIn(layer: BaseLayer, view: LayerView): boolean {
  const extent = layer.getExtent()

  return view.zoom > layer.getMinZoom() && (extent == null || intersects(extent, view.extent))
}

function layerIcon(key: string): IconName {
  if (key === OSM_LAYER_KEY) return 'map'
  if (key === MARKERS_LAYER_KEY) return 'map-pin'
  return 'layers'
}

/** `ImageTile`'s own loader always sets `crossOrigin`, so a service without CORS headers would draw
 *  blank. */
function loadWithoutCors(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', () => reject(new Error(`tile failed: ${src}`)))
    image.src = src
  })
}
