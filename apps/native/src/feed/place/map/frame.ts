import type { Coords } from '@grnyte/shared/geo/coords'
import { toMercator } from '@grnyte/shared/geo/mercator'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
import { createView, type Padding } from '../../../map/camera/view'

/** Where a point lies on the picture, from its top left. */
export interface Spot {
  x: number
  y: number
}

/** The web's, for one place. */
const CLOSE = 16
/** Where the base map's tiles end. */
const CLOSEST = 19
/** Of the height, free on every side: room for a marker, and for the credit. */
const EDGE = 0.3

/** The picture that shows all `points`, its zoom as MapLibre counts it. */
export function frameOf(
  points: readonly Coords[],
  width: number,
  height: number,
  edges: Padding = [height * EDGE, height * EDGE, height * EDGE, height * EDGE],
): { center: LonLat; spots: Spot[]; zoom: number } {
  const places = points.map(({ lat, long }) => toMercator([long, lat]))
  const xs = places.map(([x]) => x)
  const ys = places.map(([, y]) => y)
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  const view = createView({ maxZoom: box[0] === box[2] && box[1] === box[3] ? CLOSE : CLOSEST, move: () => undefined })
  view.resize([width, height], edges)
  view.fit(box)
  const [x, y] = view.getCenter()!
  const metres = view.getResolution()!
  return {
    ...view.first()!,
    spots: places.map((place) => ({ x: width / 2 + (place[0] - x) / metres, y: height / 2 - (place[1] - y) / metres })),
  }
}
