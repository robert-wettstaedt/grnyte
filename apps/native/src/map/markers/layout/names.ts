import { HALF_SIZE, toMercator } from '@grnyte/shared/geo/mercator'
import { fade, type Zooms } from '@grnyte/shared/map/markers/fade'
import { MARKER_SIZE } from '@grnyte/shared/map/markers/look'
import { placeNames, startPast, type Side } from '@grnyte/shared/map/markers/names'
import { markerRadius, markerZooms } from '@grnyte/shared/map/markers/tap'
import type { Place } from '../places/places'

export interface NameLook {
  /** Points between a marker's edge and its name. */
  gap: number
  selected?: string
  widthOf: (place: Place) => number
}

/** From the lowest point of an outline to a name below it. */
export const FOOT_GAP = 4

/** Map metres per point. */
const resolutionAt = (zoom: number) => (2 * HALF_SIZE) / 256 / 2 ** zoom

/** Where `at` lies on the whole map at `zoom`, in points, y down. */
export const pointAt = (at: [number, number], zoom: number): [number, number] => {
  const [x, y] = toMercator(at)
  return [x / resolutionAt(zoom), -y / resolutionAt(zoom)]
}

/** Its outline around its own centre, in points at `zoom`, y down. */
const lineOf = (place: Place, zoom: number): [number, number][] => {
  const kept = lines.get(place)
  if (kept?.zoom === zoom) return kept.line
  const [x, y] = pointAt(place.at, zoom)
  const line = (place.hull ?? []).map((corner): [number, number] => {
    const [cx, cy] = pointAt(corner, zoom)
    return [cx - x, cy - y]
  })
  lines.set(place, { line, zoom })
  return line
}

// A name asks for its outline once per side it tries.
const lines = new WeakMap<Place, { line: [number, number][]; zoom: number }>()

const isGone = (place: Place, zoom: number, selected?: string) =>
  fade('marker', zoom, markerZooms(place, selected)) < 0.05

/** Points from a marker's centre to its name with the map at rest on `zoom`: past its outline where that would run
 *  through the name, and 0 once the marker has handed over, when the name takes the middle. */
export function nameStart(place: Place, zoom: number, side: Side, { gap, selected, widthOf }: NameLook): number {
  const gone = isGone(place, zoom, selected)
  const start = gone ? 0 : markerRadius(place, selected) + gap
  if (place.hull == null) return start
  const line = lineOf(place, zoom)
  // Selected, the name always shows: below the whole outline, which grows between the zooms a start is laid out for.
  if (place.key === selected) return Math.max(start, footOf(line) + FOOT_GAP)
  if (gone) return start
  if (isCovered(place, line, zoom, selected)) return start
  return startPast(line, side, { gap, start, width: widthOf(place) })
}

/** Points from an outline's centre down to its lowest corner. */
const footOf = (line: [number, number][]) => Math.max(...line.map(([, y]) => y))

/** The spot straight below a place's centre, level with its outline's lowest corner. */
export const footAt = (place: Place): [number, number] => [
  place.at[0],
  Math.min(place.at[1], ...(place.hull ?? []).map(([, lat]) => lat)),
]

/** Whether its own marker hides the outline: two thirds of it, because an outline is not always centred under it. */
function isCovered(place: Place, line: [number, number][], zoom: number, selected?: string) {
  const across = Math.max(
    ...[0, 1].map((axis) => Math.max(...line.map((p) => p[axis])) - Math.min(...line.map((p) => p[axis]))),
  )
  return across < (MARKER_SIZE[place.kind] * 2) / 3 && fade('marker', zoom, markerZooms(place, selected)) === 1
}

/** The one whole zoom before its children take over, where an area's or sector's name shows whatever it covers. */
export const sureZoom = ({ fullFrom, handover }: Zooms): number | undefined =>
  handover == null ? undefined : Math.max(fullFrom, handover - 1)

/** Where each name goes that always shows, by place key: laid out for its own zoom among the markers and names drawn
 *  there, the area or sector with more routes choosing first. A selection moves none of them. */
export function sureNames(places: Place[], look: NameLook): Map<string, { side: Side; start: number; zoom: number }> {
  const shapes = places.filter(({ kind }) => kind === 'area' || kind === 'sector')
  const result = new Map<string, { side: Side; start: number; zoom: number }>()
  // Once, not per zoom: a large region has a thousand of them and a dozen zooms.
  const flat = shapes.map((place) => ({
    at: toMercator(place.at),
    place,
    radius: markerRadius(place),
    zooms: markerZooms(place),
  }))
  for (const zoom of new Set(shapes.map(({ zooms }) => sureZoom(zooms)))) {
    if (zoom == null) continue
    const spots = flat.map(({ at: [x, y], place, radius, zooms }) => ({
      place,
      radius,
      x: x / resolutionAt(zoom),
      y: -y / resolutionAt(zoom),
      zooms,
    }))
    const drawn = spots.filter(({ zooms }) => fade('marker', zoom, zooms) > 0)
    const names = spots
      .filter(({ place }) => sureZoom(place.zooms) === zoom)
      // Plain order: a thousand names compared by locale take a third of a second on a phone.
      .sort((a, b) => b.place.count - a.place.count || (a.place.key < b.place.key ? -1 : 1))
      .map(({ place, x, y }) => {
        // Asked for several times a side while the names are placed.
        const starts: Partial<Record<Side, number>> = {}
        return {
          key: place.key,
          startOf: (side: Side) => (starts[side] ??= nameStart(place, zoom, side, look)),
          width: look.widthOf(place),
          x,
          y,
        }
      })
    const sides = placeNames(names, drawn)
    for (const { key, startOf } of names) {
      const side = sides.get(key) ?? 'below'
      result.set(key, { side, start: startOf(side), zoom })
    }
  }
  return result
}
