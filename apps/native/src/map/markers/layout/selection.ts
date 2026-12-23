import type { LonLat } from '@grnyte/shared/map/markers/hull'
import { selectionBox } from '@grnyte/shared/map/markers/names'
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

/** What of a tapped place has to show, on screen with the map zoomed out by `out`: a block or parking spot needs its
 *  marker and name, an area or sector its whole outline. The map may zoom out for `outlineAt` only. */
export function selectionBoxes(
  place: Place,
  { centre, size: [width, height], zoom }: View,
  look: Omit<NameLook, 'selected'>,
): { boxAt: (out: number) => Box; outlineAt?: (out: number) => Box } {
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
    return selectionBox(screen(place.at, out), {
      outline: place.hull && outlineAt(out),
      radius: markerRadius(place, place.key),
      start: nameStart(place, zoom - out, 'below', selected),
      width: look.widthOf(place),
    })
  }

  return { boxAt, outlineAt: place.hull == null ? undefined : outlineAt }
}
