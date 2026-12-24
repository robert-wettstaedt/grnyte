import type { MapFocus } from '@grnyte/shared/map/camera'
import { boxFocus, pointFocus } from '@grnyte/shared/map/focus'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
import type { Box } from '@grnyte/shared/map/reveal'
import { pointAt } from './names'
import type { View } from './selection'

/** Matches further than this from the best one are left out of the frame. A guess, tuned on a device. */
const NEAR_METRES = 50_000
const DEGREE_METRES = 111_320

const metres = ([long, lat]: LonLat, [long2, lat2]: LonLat) =>
  Math.hypot((lat2 - lat) * DEGREE_METRES, (long2 - long) * DEGREE_METRES * Math.cos((lat * Math.PI) / 180))

/** Where a search that was sent takes the map. `matches` are the drawn ones, best first. Nowhere while one of them is
 *  in `free`, the part of the map nothing covers: else to the best one, with those near it. */
export function searchFocus(
  matches: readonly LonLat[],
  { centre, size: [width, height], zoom }: View,
  [left, top, right, bottom]: Box,
  padding: NonNullable<MapFocus['padding']>,
): MapFocus | null {
  const [cx, cy] = pointAt(centre, zoom)
  const seen = matches.some((at) => {
    const [x, y] = pointAt(at, zoom)
    const [sx, sy] = [width / 2 + x - cx, height / 2 + y - cy]
    return sx >= left && sx <= right && sy >= top && sy <= bottom
  })
  if (seen || matches.length === 0) return null
  const near = matches.filter((at) => metres(matches[0], at) <= NEAR_METRES)
  const points = near.map(([long, lat]) => ({ lat, long }))
  return near.length === 1 ? pointFocus(points[0], padding) : boxFocus(points, padding)
}
