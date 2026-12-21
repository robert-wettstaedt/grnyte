import { fade, PARKING_ZOOMS } from '@grnyte/shared/map/markers/fade'
import { TAP_SIZE } from '@grnyte/shared/map/markers/look'
import { markerRadius, markerZooms, type Hits } from '@grnyte/shared/map/markers/tap'
import type { Box } from '@grnyte/shared/map/reveal'
import { getHeight, getWidth } from 'ol/extent.js'
import Feature from 'ol/Feature.js'
import { Polygon } from 'ol/geom.js'
import Point from 'ol/geom/Point.js'
import VectorLayer from 'ol/layer/Vector.js'
import type OlMap from 'ol/Map.js'
import { fromLonLat } from 'ol/proj.js'
import { measureTextWidth } from 'ol/render/canvas.js'
import { Vector as VectorSource } from 'ol/source.js'
import type { Style } from 'ol/style.js'
import { getUid } from 'ol/util.js'
import type { AreaShape, BlockShape } from '../base/data.svelte'
import type { Coords } from '../base/map'
import { MarkerPicture } from './layer'
import { hullStyle, labelStyle, markerStyle, NAME_HEIGHT, nameFont, type MapLook, type MapMarker } from './styles'

const NO_GRADES: Map<number, number> = new Map()

const AREA_KEY = 'area-'

/** Areas and sectors share their ids, so they share the prefix. */
export const markerKey = (kind: 'area' | 'block' | 'parking', id: number) => `${kind}-${id}`

export const areaMarker = ({
  area,
  centre,
  gradeCounts,
  kind,
  lone,
  ring,
  routeCount,
  zooms,
}: AreaShape): MapMarker => ({
  at: centre,
  count: routeCount,
  foot: [centre[0], Math.min(...ring.map(([, lat]) => lat))],
  grades: gradeCounts,
  id: area.id,
  key: markerKey('area', area.id),
  kind,
  lone,
  name: area.name,
  zooms,
})

export const blockMarker = ({ block, room, routeCount, zooms }: BlockShape): MapMarker & { room: number } => ({
  at: [block.geolocation!.long, block.geolocation!.lat],
  count: routeCount,
  estimated: block.geolocation!.estimated,
  grades: NO_GRADES,
  id: block.id,
  key: markerKey('block', block.id),
  kind: 'block',
  name: block.name,
  room,
  zooms,
})

export const parkingMarker = (spot: Coords & { id?: number }, name = '', zooms = PARKING_ZOOMS): MapMarker => ({
  at: [spot.long, spot.lat],
  count: 0,
  grades: NO_GRADES,
  id: spot.id,
  key: markerKey('parking', spot.id ?? 0),
  kind: 'parking',
  name,
  zooms,
})

const isArea = (key?: string) => key?.startsWith(AREA_KEY) === true

export const pointFeature = (marker: MapMarker): Feature =>
  new Feature({ geometry: new Point(fromLonLat(marker.at)), marker })

const hullFeature = (marker: MapMarker, ring: AreaShape['ring']): Feature =>
  new Feature({ geometry: new Polygon([ring.map((at) => fromLonLat(at))]), marker })

const markerOf = (feature: { get: (key: string) => unknown }) => feature.get('marker') as MapMarker

type Look = Omit<MapLook, 'zoom'>

const DECLUTTER_GROUP = 'markers'

const byCreation = (a: Feature, b: Feature) => Number(getUid(a)) - Number(getUid(b))

interface MarkerLayersOptions {
  look: Look
  /** Drawn between the outlines and the names. */
  path: VectorLayer
  /** Set on what is added to the map, so the layers sheet can list and toggle it. */
  properties: Record<string, string>
  visible: boolean
}

interface Parts {
  hulls: VectorLayer
  labels: VectorLayer
  markers: VectorLayer
  picture: MarkerPicture
  selectedLabel: VectorLayer
}

/** Replaces the features in place, so a sync from another client never flashes the map. */
const setFeatures = (layer: VectorLayer, features: Feature[]) => {
  const source = layer.getSource()!
  source.clear()
  source.addFeatures(features)
}

/** Adds the markers to `map`. Bottom to top: hulls, path, names, markers, the selected name. A declutter group starts at
 *  its top layer, so every marker is there before any other name looks for room. */
export function createMarkerLayers(map: OlMap, { look, path, properties, visible }: MarkerLayersOptions) {
  // Read once per change instead of once per marker and frame.
  let current = look
  const layer = (style: (marker: MapMarker, look: MapLook, across: number) => Style[], options = {}) =>
    new VectorLayer({
      source: new VectorSource(),
      style: (feature, resolution) => {
        const zoom = map.getView().getZoomForResolution(resolution) ?? 0
        const extent = feature.getGeometry()!.getExtent()
        const across = Math.max(getWidth(extent), getHeight(extent)) / resolution
        return style(markerOf(feature), { ...current, zoom }, across)
      },
      ...options,
    })

  const hulls = layer(hullStyle)
  const isSelected = ({ key }: MapMarker, { selected }: MapLook) => key === selected
  const labels = layer((marker, look) => (isSelected(marker, look) ? [] : labelStyle(marker, look)), {
    // Within one kind the first drawn keeps its name: the one with more routes.
    declutter: DECLUTTER_GROUP,
    renderOrder: (a: Feature, b: Feature) => markerOf(b).count - markerOf(a).count || byCreation(a, b),
  })
  const markers = layer(markerStyle, { declutter: DECLUTTER_GROUP })
  // Above the markers: the one name that must stay readable among them.
  const selectedLabel = layer((marker, look) => (isSelected(marker, look) ? labelStyle(marker, look) : []), {
    declutter: DECLUTTER_GROUP,
    source: labels.getSource(),
  })
  const picture = new MarkerPicture([labels, markers, selectedLabel], { follows: true, zIndex: 2 })
  const pictures = [new MarkerPicture([hulls, path], { zIndex: 1 }), picture]
  for (const one of pictures) {
    one.setProperties(properties)
    one.setVisible(visible)
    map.addLayer(one)
  }
  const parts: Parts = { hulls, labels, markers, picture, selectedLabel }

  return {
    dispose() {
      for (const one of pictures) {
        map.removeLayer(one)
        one.dispose()
      }
      for (const one of [hulls, path, labels, markers, selectedLabel]) {
        // Removing only detaches. Svelte's batching holds the previous value of every source it
        // wrote, so without this the renderer, its canvas and the features outlive the map.
        one.getSource()?.clear()
        one.dispose()
      }
    },
    hitsAt: (pixel: number[]) => hitsAt(map, parts, pixel),
    selectionBox: (marker: MapMarker) => selectionBox(map, parts, marker),
    setHulls(shapes: { marker: MapMarker; ring: AreaShape['ring'] }[]) {
      setFeatures(
        hulls,
        shapes.map(({ marker, ring }) => hullFeature(marker, ring)),
      )
    },
    setLook(next: Look) {
      // Thousands of outlines are slow to paint, and selecting a block or parking spot changes none.
      const selection = next.selected !== current.selected && (isArea(next.selected) || isArea(current.selected))
      const outlines = selection || next.dark !== current.dark || next.primary !== current.primary
      current = next
      for (const one of [...(outlines ? [hulls] : []), labels, markers, selectedLabel]) one.changed()
    },
    setMarkers(all: MapMarker[]) {
      setFeatures(markers, all.map(pointFeature))
      // Features of their own: OpenLayers reports a hit on a hidden name when it shares one with its marker.
      setFeatures(labels, all.map(pointFeature))
    },
    setPaths: (features: Feature[]) => setFeatures(path, features),
  }
}

/** What a tap at `pixel` could mean. Distances come from the markers' centres, not from what is drawn there. */
function hitsAt(
  map: OlMap,
  { hulls, labels, markers, picture, selectedLabel }: Parts,
  pixel: number[],
): Hits<MapMarker> {
  const resolution = map.getView().getResolution()
  if (resolution == null || !picture.getVisible()) return { hulls: [], markers: [], names: [] }

  const [x, y] = map.getCoordinateFromPixel(pixel)
  const reach = (TAP_SIZE / 2) * resolution
  const asDrawn = (features: Feature[]) => [...features].sort(byCreation)

  // The gaps between letters belong to the name.
  const names = [selectedLabel, labels]
    .flatMap((part) => picture.featuresAt(part, [x, y], 4))
    .map(markerOf)
    .reverse()

  return {
    hulls: asDrawn(hulls.getSource()!.getFeaturesAtCoordinate([x, y])).map(markerOf),
    markers: asDrawn(markers.getSource()!.getFeaturesInExtent([x - reach, y - reach, x + reach, y + reach])).map(
      (feature) => {
        const [fx, fy] = (feature.getGeometry() as Point).getCoordinates()
        return { distance: Math.hypot(fx - x, fy - y) / resolution, marker: markerOf(feature) }
      },
    ),
    names,
  }
}

/** What must show of a selected marker, in pixels: it, its name and, for an area or sector, its outline. */
function selectionBox(map: OlMap, { hulls }: Parts, marker: MapMarker): Box {
  const pixel = (at: number[]) => map.getPixelFromCoordinate(at)
  const zoom = map.getView().getZoom() ?? 0
  const outline = hulls
    .getSource()
    ?.getFeatures()
    .find((feature) => markerOf(feature).key === marker.key)
  const half = measureTextWidth(nameFont(marker.kind), marker.name) / 2

  const [x, y] = pixel(fromLonLat(marker.at))
  const around = markerRadius(marker, marker.key)
  const own: Box = [x - Math.max(around, half), y - around, x + Math.max(around, half), y + around + NAME_HEIGHT]
  const extent = outline?.getGeometry()?.getExtent()
  if (extent == null) return own

  const [left, bottom] = pixel([extent[0], extent[1]])
  const [right, top] = pixel([extent[2], extent[3]])
  // Its marker gone, only the name is left, below the outline.
  if (fade('marker', zoom, markerZooms(marker, marker.key)) === 0) {
    return [Math.min(left, x - half), top, Math.max(right, x + half), bottom + NAME_HEIGHT]
  }
  return [Math.min(left, own[0]), Math.min(top, own[1]), Math.max(right, own[2]), Math.max(bottom, own[3])]
}
