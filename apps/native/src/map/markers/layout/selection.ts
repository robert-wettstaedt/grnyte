import { fromMercator, HALF_SIZE } from '@grnyte/shared/geo/mercator'
import { leastMove } from '@grnyte/shared/map/camera'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
import { NAME_HEIGHT } from '@grnyte/shared/map/markers/names'
import { markerRadius } from '@grnyte/shared/map/markers/tap'
import type { Box } from '@grnyte/shared/map/reveal'
import type { Place } from '../places/places'
import { nameStart, pointAt, type NameLook } from './names'

/** The camera: its zoom as the shared rules count it, the map's size in points. */
export interface View {
  centre: LonLat
  size: [width: number, height: number]
  zoom: number
}

/** The least camera move that shows a tapped place in `free`, the part of the map nothing covers, or nothing where it
 *  already shows. A block or parking spot needs its marker and name, an area or sector its whole outline, and only
 *  an outline zooms the map out. */
export function selectionMove(
  place: Place,
  { centre, size: [width, height], zoom }: View,
  free: Box,
  look: Omit<NameLook, 'selected'>,
): undefined | { centre: LonLat; zoom: number } {
  const selected = { ...look, selected: place.key }
  const screen = (at: LonLat, out: number): [number, number] => {
    const [x, y] = pointAt(at, zoom - out)
    const [cx, cy] = pointAt(centre, zoom - out)
    return [width / 2 + x - cx, height / 2 + y - cy]
  }
  const outlineAt = (out: number): Box => {
    const corners = place.hull!.map((corner) => screen(corner, out))
    const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)]
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  }
  const boxAt = (out: number): Box => {
    const [x, y] = screen(place.at, out)
    const around = markerRadius(place, place.key)
    const half = Math.max(around, look.widthOf(place) / 2)
    const foot = y + nameStart(place, zoom - out, 'below', selected) + NAME_HEIGHT
    if (place.hull == null) return [x - half, y - around, x + half, foot]
    const [left, top, right, bottom] = outlineAt(out)
    return [Math.min(left, x - half), Math.min(top, y - around), Math.max(right, x + half), Math.max(bottom, foot)]
  }

  const { out, shift } = leastMove(boxAt, free, [width / 2, height / 2], place.hull == null ? undefined : outlineAt)
  if (out === 0 && shift[0] === 0 && shift[1] === 0) return undefined
  const metres = (2 * HALF_SIZE) / 256 / 2 ** (zoom - out)
  const [cx, cy] = pointAt(centre, zoom - out)
  return { centre: fromMercator([(cx - shift[0]) * metres, -(cy - shift[1]) * metres]), zoom: zoom - out }
}
