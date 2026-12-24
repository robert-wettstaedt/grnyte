import { fromMercator, resolutionAt, toMercator } from '@grnyte/shared/geo/mercator'
import { fade, type Zooms } from '@grnyte/shared/map/markers/fade'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
import {
  besideMarker,
  boxOf,
  FOOT_GAP,
  footOf,
  isCovered,
  placeNames,
  reachOver,
  ringAround,
  nameStart as sharedStart,
  sureNames as sharedSureNames,
  type Ring,
  type NameLook as SharedLook,
  type Side,
} from '@grnyte/shared/map/markers/names'
import { labelZooms, markerRadius, markerZooms } from '@grnyte/shared/map/markers/tap'
import type { Box } from '@grnyte/shared/map/reveal'
import type { Place } from '../places/places'

export type NameLook = Omit<SharedLook<Place>, 'ringOf'>

/** Where `at` lies on the whole map at `zoom`, in points, y down. */
export const pointAt = (at: LonLat, zoom: number): [number, number] => {
  const [x, y] = toMercator(at)
  return [x / resolutionAt(zoom), -y / resolutionAt(zoom)]
}

// By the outline, which a selection keeps: projecting it is the slow part of placing a name.
const rings = new WeakMap<LonLat[], Ring>()

export const ringOf = ({ at, hull }: Place): Ring | undefined => {
  if (hull == null) return undefined
  let ring = rings.get(hull)
  if (ring == null) rings.set(hull, (ring = ringAround(at, hull)))
  return ring
}

/** Where on the map a name is anchored, and the points from there to the name. */
interface Hang {
  at: LonLat
  start: number
}

/** Points from a marker's centre to its name with the map at rest on `zoom`, by the shared rule. The open place's name
 *  starts below its whole outline at every zoom: that grows between the zooms MapLibre lays a start out for. */
export function nameStart(place: Place, zoom: number, side: Side, look: NameLook): number {
  const ring = ringOf(place)
  return ring != null && place.key === look.selected
    ? Math.max(besideMarker(place, zoom, look), footOf(ring) / resolutionAt(zoom) + FOOT_GAP)
    : sharedStart(place, zoom, side, { ...look, ringOf })
}

/** Straight out from a marker, x to the right and y down. */
const OUT: Record<Side, [x: number, y: number]> = { above: [0, -1], below: [0, 1], left: [-1, 0], right: [1, 0] }

/** Where a name hangs that its outline runs through at `zoom` or would before the next whole one: level with the
 *  outline's furthest reach over it, a spot that moves with the outline in a pinch, and the points from there to the
 *  name. Absent where the name can stay beside the marker. */
export function hangOf(
  place: Place,
  zoom: number,
  side: Side,
  start: number,
  { gap, widthOf }: Omit<NameLook, 'selected'>,
): Hang | undefined {
  const ring = ringOf(place)
  if (ring == null || isCovered(place, ring, zoom)) return undefined
  const resolution = resolutionAt(zoom)
  const beside = besideMarker(place, zoom, { gap })
  const { crosses, far } = reachOver(ring, side, {
    gap,
    grow: 2,
    scale: 1 / resolution,
    start: beside,
    width: widthOf(place),
  })
  // Further than the start: a thin outline on both sides of the name, which has no spot between them to hang from.
  if (!crosses || far > start) return undefined
  const [x, y] = toMercator(place.at)
  const [right, down] = OUT[side]
  return { at: fromMercator([x + right * far * resolution, y - down * far * resolution]), start: start - far }
}

/** The spot straight below a place's centre, level with its outline's lowest corner. */
export const footAt = (place: Place): LonLat => [
  place.at[0],
  Math.min(place.at[1], ...(place.hull ?? []).map(([, lat]) => lat)),
]

/** The one whole zoom before its children take over, where an area's or sector's name shows whatever it covers. */
export const sureZoom = ({ fullFrom, handover }: Zooms): number | undefined =>
  handover == null ? undefined : Math.max(fullFrom, handover - 1)

interface SureName {
  /** Kept with it: a selection asks again for the few names it moves only. */
  hang?: Hang
  side: Side
  start: number
  /** The whole zoom it is laid out for. */
  zoom: number
}

/** The names among `names` that lie in the way of the open place's own, each on its new side. The rest stay: placing
 *  all of a large region again takes half a second. */
export function makeRoom(
  names: ReadonlyMap<string, SureName>,
  places: Place[],
  open: Place,
  look: Omit<NameLook, 'selected'>,
): Map<string, SureName> {
  const moved = new Map<string, SureName>()
  const zoomsOpen = markerZooms(open, open.key)
  for (const zoom of new Set([...names.values()].map((name) => name.zoom))) {
    if (fade('label', zoom, zoomsOpen) === 0) continue
    const nameOf = (place: Place, startOf: (side: Side) => number) => {
      const [x, y] = pointAt(place.at, zoom)
      return { key: place.key, startOf, width: look.widthOf(place), x, y }
    }
    const own = nameOf(open, (side) => nameStart(open, zoom, side, openLook(open, look)))
    const ownBox = boxOf(own, 'below')
    const shown = places.filter(({ key }) => key !== open.key && names.get(key)?.zoom === zoom)
    const placed = shown.map((place) => {
      const { side, start } = names.get(place.key)!
      const held = nameOf(place, () => start)
      return meet(boxOf(held, side), ownBox)
        ? { ...nameOf(place, (other) => nameStart(place, zoom, other, look)), place }
        : { ...held, settled: side }
    })
    if (placed.every((name) => 'settled' in name)) continue
    const markers = places
      .filter((place) => fade('marker', zoom, markerZooms(place, open.key)) > 0)
      .map((place) => {
        const [x, y] = pointAt(place.at, zoom)
        return { radius: markerRadius(place, open.key), x, y }
      })
    const sides = placeNames([{ ...own, settled: 'below' }, ...placed], markers)
    for (const name of placed) {
      if ('settled' in name) continue
      const side = sides.get(name.key) ?? 'below'
      const start = name.startOf(side)
      moved.set(name.key, { hang: hangOf(name.place, zoom, side, start, look), side, start, zoom })
    }
  }
  return moved
}

/** Whether the plain name of `place` shows at `zoom` where the open place's goes: under a marker without an outline. */
export const keepsName = (place: Place, zoom: number): boolean =>
  place.hull == null && fade('label', zoom, labelZooms(place)) === 1

/** How the open place's name is laid out. Without an outline it starts where the plain name does: the map fades a
 *  name in at a new place, and cannot move one. */
export const openLook = <Look extends Omit<NameLook, 'selected'>>(open: Place, look: Look) => ({
  ...look,
  gap: open.hull == null ? look.gap - markerRadius(open, open.key) + markerRadius(open) : look.gap,
  selected: open.key,
})

/** Where each name goes that always shows, by place key, each laid out for its own zoom. A selection moves only those in
 *  its way (`makeRoom`). */
export function sureNames(places: Place[], look: NameLook): Map<string, SureName> {
  const names = new Map<string, SureName>()
  const byKey = new Map(places.map((place) => [place.key, place]))
  for (const zoom of new Set(places.map((place) => sureZoom(place.zooms)))) {
    if (zoom == null) continue
    for (const [key, { side, start }] of sharedSureNames(places, zoom, { ...look, ringOf })) {
      names.set(key, { hang: hangOf(byKey.get(key)!, zoom, side, start, look), side, start, zoom })
    }
  }
  return names
}

const meet = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
