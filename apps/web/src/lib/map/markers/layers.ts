import { fade, nameZoom, PARKING_ZOOMS, showsName } from '@grnyte/shared/map/markers/fade'
import { TAP_SIZE } from '@grnyte/shared/map/markers/look'
import { markerRadius, markerZooms, type Hits } from '@grnyte/shared/map/markers/tap'
import type { Box } from '@grnyte/shared/map/reveal'
import { buffer } from 'ol/extent.js'
import Feature from 'ol/Feature.js'
import { Polygon } from 'ol/geom.js'
import Point from 'ol/geom/Point.js'
import VectorLayer from 'ol/layer/Vector.js'
import type OlMap from 'ol/Map.js'
import { fromLonLat } from 'ol/proj.js'
import { Vector as VectorSource } from 'ol/source.js'
import type { Style } from 'ol/style.js'
import { getUid } from 'ol/util.js'
import type { AreaShape, BlockShape } from '../base/data.svelte'
import type { Coords } from '../base/map'
import { MarkerPicture } from './layer'
import { NAME_HEIGHT, placeNames, type Side } from './names'
import {
  hullStyle,
  labelStyle,
  markerStyle,
  nameStart,
  nameWidth,
  outlineGrowth,
  outlineOf,
  resolutionAt,
  type MapLook,
  type MapMarker,
} from './styles'

const NO_GRADES: Map<number, number> = new Map()

const AREA_KEY = 'area-'

/** Areas and sectors share their ids, so they share the prefix. */
export const markerKey = (kind: 'area' | 'block' | 'parking', id: number) => `${kind}-${id}`

export const areaMarker = ({
  area,
  centre,
  gradeCounts,
  hull,
  kind,
  lone,
  routeCount,
  zooms,
}: AreaShape): MapMarker => ({
  at: centre,
  count: routeCount,
  grades: gradeCounts,
  hull: { out: hull.out, shape: new Polygon([hull.ring.map((at) => fromLonLat(at))]) },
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

/** Whether its name shows whatever it covers. */
const isSure = (marker: MapMarker, { selected, zoom }: MapLook) =>
  marker.key === selected || showsName(nameZoom(zoom), marker.zooms)

const isArea = (key?: string) => key?.startsWith(AREA_KEY) === true

export const pointFeature = (marker: MapMarker): Feature =>
  new Feature({ geometry: new Point(fromLonLat(marker.at)), marker })

const hullFeature = (marker: MapMarker): Feature => new Feature({ geometry: marker.hull!.shape, marker })

const drawnHull = (marker: MapMarker, look: MapLook): Polygon =>
  outlineGrowth(marker, look) === 0 ? marker.hull!.shape : new Polygon([outlineOf(marker, look)])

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
  sureLabels: VectorLayer
}

/** Replaces the features in place, so a sync from another client never flashes the map. */
const setFeatures = (layer: VectorLayer, features: Feature[]) => {
  const source = layer.getSource()!
  source.clear()
  source.addFeatures(features)
}

/** Adds the markers to `map`. Bottom to top: hulls, path, names, markers, the names that always show. A declutter group starts at
 *  its top layer, so every marker is there before any other name looks for room. */
export function createMarkerLayers(map: OlMap, { look, path, properties, visible }: MarkerLayersOptions) {
  // Read once per change instead of once per marker and frame.
  let current = look
  const layer = (style: (marker: MapMarker, look: MapLook) => Style[], options = {}) =>
    new VectorLayer({
      source: new VectorSource(),
      style: (feature, resolution) => {
        const zoom = map.getView().getZoomForResolution(resolution) ?? 0
        return style(markerOf(feature), { ...current, zoom })
      },
      ...options,
    })

  const hulls = layer((marker, look) => {
    const styles = hullStyle(marker, look)
    // A speck has no line that could touch anything.
    if (!styles.some((style) => style.getStroke() != null)) return styles
    const drawn = drawnHull(marker, look)
    for (const style of styles) style.setGeometry(drawn)
    return styles
  })
  const labels = layer((marker, look) => (isSure(marker, look) ? [] : labelStyle(marker, look)), {
    // Within one kind the first drawn keeps its name: the one with more routes.
    declutter: DECLUTTER_GROUP,
    renderOrder: (a: Feature, b: Feature) => markerOf(b).count - markerOf(a).count || byCreation(a, b),
  })
  const markers = layer(markerStyle, { declutter: DECLUTTER_GROUP })
  let sides: undefined | { look: Look; places: Map<string, Side>; zoom: number }
  const sideOf = (marker: MapMarker, look: MapLook) => {
    // Once per level, so no name changes sides during a zoom.
    const zoom = nameZoom(look.zoom)
    if (sides?.look !== current || sides.zoom !== zoom) {
      const all = labels.getSource()!.getFeatures().map(markerOf)
      sides = { look: current, places: sidesOf(all, { ...look, zoom }), zoom }
    }
    return sides.places.get(marker.key)
  }
  // Above the markers: the names that must stay readable among them.
  const sureLabels = layer(
    (marker, look) => (isSure(marker, look) ? labelStyle(marker, look, sideOf(marker, look)) : []),
    {
      declutter: DECLUTTER_GROUP,
      // OpenLayers finds a name only this near its marker, and one beside it can be long.
      renderBuffer: 300,
      source: labels.getSource(),
    },
  )
  const picture = new MarkerPicture([labels, markers, sureLabels], { follows: true, zIndex: 2 })
  const pictures = [new MarkerPicture([hulls, path], { zIndex: 1 }), picture]
  for (const one of pictures) {
    one.setProperties(properties)
    one.setVisible(visible)
    map.addLayer(one)
  }
  const parts: Parts = { hulls, labels, markers, picture, sureLabels }

  return {
    dispose() {
      for (const one of pictures) {
        map.removeLayer(one)
        one.dispose()
      }
      for (const one of [hulls, path, labels, markers, sureLabels]) {
        // Removing only detaches. Svelte's batching holds the previous value of every source it
        // wrote, so without this the renderer, its canvas and the features outlive the map.
        one.getSource()?.clear()
        one.dispose()
      }
    },
    hitsAt: (pixel: number[]) => hitsAt(map, parts, pixel, current),
    outlineBox: (marker: MapMarker, out: number) => outlineBox(map, marker, current, out),
    selectionBox: (marker: MapMarker, out: number) => selectionBox(map, marker, current, out),
    setHulls: (shapes: MapMarker[]) => setFeatures(hulls, shapes.map(hullFeature)),
    setLook(next: Look) {
      // Thousands of outlines are slow to paint, and selecting a block or parking spot changes none.
      const selection = next.selected !== current.selected && (isArea(next.selected) || isArea(current.selected))
      const outlines = selection || next.dark !== current.dark || next.primary !== current.primary
      current = next
      for (const one of [...(outlines ? [hulls] : []), labels, markers, sureLabels]) one.changed()
    },
    setMarkers(all: MapMarker[]) {
      sides = undefined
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
  { hulls, labels, markers, picture, sureLabels }: Parts,
  pixel: number[],
  current: Look,
): Hits<MapMarker> {
  const resolution = map.getView().getResolution()
  if (resolution == null || !picture.getVisible()) return { hulls: [], markers: [], names: [] }

  const zoom = map.getView().getZoom() ?? 0
  const [x, y] = map.getCoordinateFromPixel(pixel)
  const reach = (TAP_SIZE / 2) * resolution
  const asDrawn = (features: Feature[]) => [...features].sort(byCreation)

  // The gaps between letters belong to the name.
  const names = [sureLabels, labels]
    .flatMap((part) => picture.featuresAt(part, [x, y], 4))
    .map(markerOf)
    .reverse()

  return {
    hulls: asDrawn(hulls.getSource()!.getFeaturesInExtent(buffer([x, y, x, y], TAP_SIZE * resolution)))
      .map(markerOf)
      .filter((marker) => drawnHull(marker, { ...current, zoom }).intersectsCoordinate([x, y])),
    markers: asDrawn(markers.getSource()!.getFeaturesInExtent([x - reach, y - reach, x + reach, y + reach])).map(
      (feature) => {
        const [fx, fy] = (feature.getGeometry() as Point).getCoordinates()
        return { distance: Math.hypot(fx - x, fy - y) / resolution, marker: markerOf(feature) }
      },
    ),
    names,
  }
}

/** The outline of a selected area or sector, `out` levels further out than now. */
function outlineBox(map: OlMap, marker: MapMarker, current: Look, out: number): Box {
  const { pixel, zoom } = pixelsAt(map, out)
  const extent = drawnHull(marker, { ...current, selected: marker.key, zoom }).getExtent()
  const [left, bottom] = pixel([extent[0], extent[1]])
  const [right, top] = pixel([extent[2], extent[3]])
  return [left, top, right, bottom]
}

/** Where a map position lies on screen, in pixels, `out` levels further out than now. */
function pixelsAt(map: OlMap, out: number) {
  const view = map.getView()
  const zoom = (view.getZoom() ?? 0) - out
  const [center, resolution] = [view.getCenter() ?? [0, 0], resolutionAt(zoom)]
  const [width, height] = map.getSize() ?? [0, 0]
  const pixel = ([x, y]: number[]) => [
    width / 2 + (x - center[0]) / resolution,
    height / 2 - (y - center[1]) / resolution,
  ]
  return { pixel, zoom }
}

/** What should show of a selected marker, `out` levels further out than now: it, its name and its outline, if any. */
function selectionBox(map: OlMap, marker: MapMarker, current: Look, out: number): Box {
  const { pixel, zoom } = pixelsAt(map, out)
  const [x, y] = pixel(fromLonLat(marker.at))
  const around = markerRadius(marker, marker.key)
  const half = Math.max(around, nameWidth(marker) / 2)
  const foot = y + nameStart(marker, { ...current, selected: marker.key, zoom }) + NAME_HEIGHT
  if (marker.hull == null) return [x - half, y - around, x + half, foot]
  const [left, top, right, bottom] = outlineBox(map, marker, current, out)
  return [Math.min(left, x - half), Math.min(top, y - around), Math.max(right, x + half), Math.max(bottom, foot)]
}

/** Where each name goes that must show at this zoom, the area or sector with more routes choosing first. */
function sidesOf(all: MapMarker[], look: MapLook): Map<string, Side> {
  const resolution = resolutionAt(look.zoom)
  const spots = all
    .filter(({ kind }) => kind === 'area' || kind === 'sector')
    .map((marker) => {
      const [x, y] = fromLonLat(marker.at)
      return { marker, radius: markerRadius(marker, look.selected), x: x / resolution, y: -y / resolution }
    })
  const drawn = spots.filter(({ marker }) => fade('marker', look.zoom, markerZooms(marker, look.selected)) > 0)
  const names = spots
    .filter(({ marker }) => isSure(marker, look))
    .sort((a, b) => b.marker.count - a.marker.count || a.marker.key.localeCompare(b.marker.key))
    .map(({ marker, x, y }) => ({
      key: marker.key,
      settled: marker.key === look.selected,
      startOf: (side: Side) => nameStart(marker, look, side),
      width: nameWidth(marker),
      x,
      y,
    }))
  return placeNames(names, drawn)
}
