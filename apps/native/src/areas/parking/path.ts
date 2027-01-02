import type { Coords } from '@grnyte/shared/geo/coords'
import { haversineMetres } from '@grnyte/shared/geo/distance'
import { encodePath } from '@grnyte/shared/geo/polyline'
import type { LatLng, MapFocus } from '@grnyte/shared/map/camera'
import type { Located } from '../../map/markers/places/places'
import { blocksIn, closeUp, framing } from '../../map/picker/start'

/** `[lat, long]`, as a stored path has them. A walking path's first point is its parking spot. */
export type Point = LatLng

const SAME_SPOT_METRES = 1

const coords = ([lat, long]: Point): Coords => ({ lat, long })

/** The path from a spot that was picked anew: the points after its start stay. */
export const fromSpot = (points: readonly Point[], { lat, long }: Coords): readonly Point[] => [
  [lat, long],
  ...points.slice(1),
]

/** The path with `point` at its end, or the same list where that is the spot of its last point. */
export function added(points: readonly Point[], point: Point): readonly Point[] {
  const last = points.at(-1)
  if (last != null && haversineMetres(coords(last), coords(point)) < SAME_SPOT_METRES) return points
  return [...points, point]
}

export const undone = (points: readonly Point[]): readonly Point[] => (points.length > 1 ? points.slice(0, -1) : points)

export const cleared = (points: readonly Point[]): readonly Point[] => points.slice(0, 1)

export function metresOf(points: readonly Point[]): number {
  let total = 0
  for (let at = 1; at < points.length; at += 1) total += haversineMetres(coords(points[at - 1]), coords(points[at]))
  return total
}

export const minutesOf = (metres: number) => Math.max(1, Math.round(metres / 1.25 / 60))

/** What the write stores. A lone parking spot is no path. */
export const encoded = (points: readonly Point[]) => (points.length >= 2 ? encodePath([...points]) : undefined)

/** The args of `areas.addParking`: its coordinates are form fields, so strings. */
export function parkingArgs(areaId: string, points: readonly Point[]) {
  const [[lat, long]] = points
  const path = encoded(points)
  return { areaId, lat: String(lat), long: String(long), ...(path != null && { path }) }
}

/** Where the path's map starts: on the parking spot and its sector's blocks, so both ends of the trail show. */
export function pathStart({
  areaId,
  located,
  spot,
}: {
  areaId: number
  located: readonly Located[]
  spot: Coords
}): MapFocus {
  const blocks = blocksIn(located, areaId)
  if (blocks.length === 0) return closeUp(spot)
  return framing([{ at: [spot.long, spot.lat] }, ...blocks])
}
