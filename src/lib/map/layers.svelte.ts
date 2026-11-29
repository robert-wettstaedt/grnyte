import type { IconName } from '$lib/components/Icon/icons'
import type { BlockDetail } from '$lib/entities/block/dto'
import type { Geolocation } from '$lib/entities/geolocation/dto'
import { buildGradeDonutSvg } from '$lib/entities/grade/donut'
import { fillBbox, mapLayerKey, type MapLayer } from '$lib/entities/region/settings'
import { intersects } from 'ol/extent.js'
import Feature, { type FeatureLike } from 'ol/Feature.js'
import Polyline from 'ol/format/Polyline'
import { LineString, Polygon } from 'ol/geom'
import Point from 'ol/geom/Point.js'
import { fromExtent } from 'ol/geom/Polygon'
import { Tile as TileLayer, Vector as VectorLayer } from 'ol/layer.js'
import type BaseLayer from 'ol/layer/Base.js'
import type OlMap from 'ol/Map.js'
import { fromLonLat, transformExtent } from 'ol/proj.js'
import { HALF_SIZE } from 'ol/proj/epsg3857.js'
import { Vector as VectorSource } from 'ol/source.js'
import ImageTile from 'ol/source/ImageTile.js'
import TileWMS from 'ol/source/TileWMS.js'
import { Fill, Stroke, Style, Text } from 'ol/style.js'
import CircleStyle from 'ol/style/Circle'
import Icon from 'ol/style/Icon'
import { createXYZ } from 'ol/tilegrid.js'
// APPROACH_COLOR is defined in `./tiles` and imported back, never the other way round. A constant
// this module shares with a non-OpenLayers renderer must not live here: `ol` lists `proj.js` under
// `sideEffects` in its package.json, so no bundler may drop it, and importing one string from this
// module would pull the whole library into StaticMap and so into every feed card.
import type { TierEntry } from './data.svelte'
import { APPROACH_COLOR } from './tiles'
import {
  BLOCK_LABEL_ZOOM,
  BLOCK_ZOOM,
  MARKERS_LAYER_KEY,
  OSM_LAYER_KEY,
  type LayerEntry,
  type LayerView,
} from './types'

// The data layers are created once (empty) and kept stable; only their features are
// rebuilt when the corresponding data changes (see Map.svelte). Recreating a layer
// reloads its styles, including the expensive donut data-URI icons below, which
// flashes the map, so we never do that on a data update.

/** How a tier's rects look: the far area tier is fainter and carries larger donuts. */
export interface TierLook {
  donut: number
  fill: string
  stroke: string
}

export const AREA_TIER_LOOK: TierLook = { donut: 36, fill: 'rgba(248, 250, 252, 0.15)', stroke: '#1f2937' }
export const SECTOR_TIER_LOOK: TierLook = { donut: 32, fill: 'rgba(255, 255, 255, 0.2)', stroke: '#313944' }

export function bboxTileUrl(template: string, z: number, x: number, y: number): string {
  const size = (2 * HALF_SIZE) / 2 ** z
  const minX = -HALF_SIZE + x * size
  const maxY = HALF_SIZE - y * size

  return fillBbox(template, `${minX},${maxY - size},${minX + size},${maxY}`)
}

export function buildBlockFeatures(
  geoBlocks: BlockDetail[],
  routeCountByBlock: Map<number, number>,
  countsUnknown = false,
): Feature[] {
  const features: Feature[] = []

  for (const block of geoBlocks) {
    const geo = block.geolocation!
    const feature = new Feature({
      blockId: block.id,
      countUnknown: countsUnknown,
      estimated: geo.estimated,
      geometry: new Point(fromLonLat([geo.long, geo.lat])),
      name: block.name,
      routeCount: routeCountByBlock.get(block.id) ?? 0,
    })
    features.push(feature)
  }

  return features
}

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

// `id` is optional so the reorder map can pass a bare reference point (no navigation),
// while the main map passes full `Geolocation`s whose `parkingId` drives click-to-open.
export function buildParkingFeatures(
  uniqueParkingLocations: (Pick<Geolocation, 'lat' | 'long'> & { id?: number })[],
): Feature[] {
  return uniqueParkingLocations.map(
    (p) =>
      new Feature({
        geometry: new Point(fromLonLat([p.long, p.lat])),
        parkingId: p.id,
      }),
  )
}

export function buildPathFeatures(uniqueLineStrings: string[]): Feature[] {
  const features: Feature[] = []
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- local dedupe, not reactive state
  const distinctPaths = [...new Set(uniqueLineStrings)]

  for (const encoded of distinctPaths) {
    try {
      const geometry = new Polyline({ geometryLayout: 'XY' }).readGeometry(encoded, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857',
      }) as LineString
      features.push(new Feature({ geometry }))
    } catch {
      // skip malformed polylines
    }
  }

  return features
}

// One rect per area or sector around its blocks, with a donut of its routes by grade. The area tier
// draws zoomed out, then the sector rects (types.ts has the zooms), then the block markers.
export function buildTierFeatures(tier: TierEntry[], look: TierLook, countsUnknown = false): Feature[] {
  return tier.map(({ area, bounds, gradeCounts, routeCount }) => {
    const [minLat, minLng, maxLat, maxLng] = bounds
    const extent = [...fromLonLat([minLng, minLat]), ...fromLonLat([maxLng, maxLat])]

    const feature = new Feature({ geometry: fromExtent(extent), name: `${area.name}` })
    feature.set('routeCount', routeCount)
    feature.set('areaId', area.id)
    feature.setStyle([
      new Style({ fill: new Fill({ color: look.fill }), stroke: new Stroke({ color: look.stroke, width: 1 }) }),
      ...createDonutMarkerStyles(area.name, countsUnknown ? null : routeCount, gradeCounts, look.donut),
    ])
    return feature
  })
}

export function createBlockLayer(mapInstance: OlMap, getSelectedId: () => number | undefined): VectorLayer {
  const layer = new VectorLayer({
    minZoom: BLOCK_ZOOM,
    source: new VectorSource(),
    style: (feature) => {
      const zoom = mapInstance.getView().getZoom() ?? 0
      const showLabel = zoom >= BLOCK_LABEL_ZOOM
      const label = countLabel(feature)
      const selected = feature.get('blockId') === getSelectedId()
      // Lift the selected block's styles above every other feature in the layer.
      const zIndex = selected ? 1000 : undefined
      const fill = new Fill({ color: selected ? primaryColor() : '#ef4444' })
      const styles: Style[] = []

      if (label != null) {
        styles.push(
          new Style({
            image: new CircleStyle({
              fill,
              radius: selected ? 14 : 12,
              stroke: new Stroke({ color: 'white', width: selected ? 2.5 : 1.5 }),
            }),
            text: new Text({
              fill: new Fill({ color: 'white' }),
              font: 'bold 10px sans-serif',
              text: label,
            }),
            zIndex,
          }),
        )
      } else {
        styles.push(
          new Style({
            image: new CircleStyle({
              fill,
              radius: selected ? 8 : 5,
              stroke: selected ? new Stroke({ color: 'white', width: 2 }) : undefined,
            }),
            zIndex,
          }),
        )
      }

      if (showLabel) {
        styles.push(
          new Style({
            text: new Text({
              backgroundFill: new Fill({ color: 'rgba(255, 255, 255, 0.8)' }),
              fill: new Fill({ color: '#000' }),
              font: '12px sans-serif',
              offsetY: 18,
              overflow: true,
              padding: [2, 4, 2, 4],
              text: feature.get('name') as string,
            }),
            zIndex,
          }),
        )
      }

      return styles
    },
    // Above the parking (zIndex 1) and path (0): the blocks are the content, so they win overlaps.
    zIndex: 2,
  })
  layer.set('layerName', 'Markers')
  return layer
}

// `minZoom` defaults to BLOCK_ZOOM (the main map's zoom tiers); the reorder map passes 0 so the
// parking always shows on its single-area view.
export function createParkingLayer(minZoom = BLOCK_ZOOM): VectorLayer {
  const layer = new VectorLayer({
    minZoom,
    source: new VectorSource(),
    // Add a subtle circular hit area so transparent parts of the icon remain clickable.
    style: [
      new Style({
        image: new CircleStyle({
          fill: new Fill({ color: 'rgba(30, 64, 175, 0.01)' }),
          radius: 14,
        }),
      }),
      new Style({
        image: new Icon({ src: 'data:image/svg+xml;utf8,' + encodeURIComponent(parkingMarkerSvg(28)) }),
      }),
    ],
    // Above the path layer (default zIndex 0) so the approach line never crosses over the marker.
    zIndex: 1,
  })
  layer.set('layerName', 'Markers')
  return layer
}

export function createPathLayer(minZoom = BLOCK_ZOOM): VectorLayer {
  const layer = new VectorLayer({
    minZoom,
    source: new VectorSource(),
    style: new Style({
      stroke: new Stroke({ color: APPROACH_COLOR, width: 2 }),
    }),
  })
  layer.set('layerName', 'Markers')
  return layer
}

export function createRegionLayers(regionLayers: MapLayer[]): TileLayer[] {
  return regionLayers.map((regionLayer) => {
    // A grid that ends at `maxZoom` makes OL enlarge that zoom's tiles instead of requesting more.
    const tileGrid = regionLayer.maxZoom == null ? undefined : createXYZ({ maxZoom: regionLayer.maxZoom })

    return new TileLayer({
      extent: regionLayer.bounds == null ? undefined : transformExtent(regionLayer.bounds, 'EPSG:4326', 'EPSG:3857'),
      minZoom: regionLayer.minZoom ?? undefined,
      opacity: regionLayer.opacity ?? undefined,
      properties: { layerKey: mapLayerKey(regionLayer), layerName: regionLayer.name },
      // No `attributions`: OL renders them as HTML and region admins write them (XSS).
      source:
        regionLayer.type === 'template'
          ? new ImageTile({
              loader: (z, x, y) => loadWithoutCors(bboxTileUrl(regionLayer.url, z, x, y)),
              tileGrid,
              transition: 0,
            })
          : new TileWMS({
              params: regionLayer.params ?? {},
              tileGrid,
              transition: 0,
              url: regionLayer.url,
            }),
    })
  })
}

export function createTierLayer(minZoom: number | undefined, maxZoom: number): VectorLayer {
  const layer = new VectorLayer({ maxZoom, minZoom, source: new VectorSource() })
  layer.set('layerName', 'Markers')
  return layer
}

/** The text inside a block's full-size marker, or undefined for the small dot of a block without routes. */
function countLabel(feature: FeatureLike): string | undefined {
  // An estimated pin shows "?": the block is somewhere around here, expect to search for it.
  if (feature.get('estimated')) return '?'
  if (feature.get('countUnknown')) return ''
  const routeCount = feature.get('routeCount') as number
  return routeCount > 0 ? String(routeCount) : undefined
}

// Marker showing the area/sector's grade histogram as a small donut with the route
// count in the center. Built once per feature (the data-URI icon is expensive to
// regenerate) and anchored at the polygon's interior point.
function createDonutMarkerStyles(
  name: string,
  count: null | number,
  gradeCounts: Map<number, number>,
  donutSize: number,
): Style[] {
  const interiorPoint = (feature: FeatureLike) => (feature.getGeometry() as Polygon).getInteriorPoint()
  const svg = buildGradeDonutSvg(gradeCounts, count, donutSize)

  return [
    new Style({
      geometry: interiorPoint,
      image: new Icon({ src: 'data:image/svg+xml;utf8,' + encodeURIComponent(svg) }),
    }),
    new Style({
      geometry: interiorPoint,
      text: new Text({
        fill: new Fill({ color: '#1f2937' }),
        font: 'bold 13px sans-serif',
        offsetY: donutSize / 2 + 12,
        overflow: true,
        stroke: new Stroke({ color: 'white', width: 3 }),
        text: name,
      }),
    }),
  ]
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
 *  blank. `TileWMS` sends none either. */
function loadWithoutCors(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', () => reject(new Error(`tile failed: ${src}`)))
    image.src = src
  })
}

/** Parking marker: a filled blue square-parking badge (lucide geometry), built from an inline SVG. */
function parkingMarkerSvg(size = 28): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}"><rect x="1" y="1" width="22" height="22" rx="5" fill="#1e40af" stroke="white" stroke-width="1.5"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}

// OpenLayers' colour parser doesn't understand `oklch`, so resolve the theme's
// primary to an `rgb(...)` string once (the browser serialises it that way).
let cachedPrimaryColor: string | undefined
/** A path being drawn (parking → area), from `[lat, lng]` points: a marker at the
 *  start (the parking) plus a dashed primary line once there's a waypoint. */
export function createDrawnPathLayer(latLngs: [number, number][]): VectorLayer {
  const coords = latLngs.map(([lat, lng]) => fromLonLat([lng, lat]))

  const features: Feature[] = [new Feature(new Point(coords[0]))]
  if (coords.length >= 2) {
    features.push(new Feature(new LineString(coords)))
  }

  const strokeStyle = new Style({
    stroke: new Stroke({ color: primaryColor(), lineCap: 'round', lineDash: [2, 9], lineJoin: 'round', width: 4 }),
  })
  const markerStyle = new Style({
    image: new CircleStyle({
      fill: new Fill({ color: primaryColor() }),
      radius: 7,
      stroke: new Stroke({ color: 'white', width: 2.5 }),
    }),
  })

  return new VectorLayer({
    source: new VectorSource({ features }),
    style: (feature) => (feature.getGeometry() instanceof Point ? markerStyle : strokeStyle),
  })
}

function primaryColor(): string {
  if (cachedPrimaryColor != null) return cachedPrimaryColor
  if (typeof document === 'undefined') return '#7c3aed'
  const probe = document.createElement('span')
  probe.style.color = 'var(--color-primary-500)'
  document.body.appendChild(probe)
  cachedPrimaryColor = getComputedStyle(probe).color || '#7c3aed'
  probe.remove()
  return cachedPrimaryColor
}
