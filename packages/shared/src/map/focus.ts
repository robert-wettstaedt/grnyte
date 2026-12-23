import type { MapFocus } from '#map/camera'
import { ENTITY_FOCUS_ZOOM } from '#map/tiers'

type Padding = NonNullable<MapFocus['padding']>
interface Point {
  lat: number
  long: number
}

/** How an opened area or sector is framed: by the box around its points, or not at all without any. */
export function boxFocus(points: readonly Point[], padding: Padding): MapFocus | null {
  if (points.length === 0) return null
  const lats = points.map(({ lat }) => lat)
  const longs = points.map(({ long }) => long)
  return { extent: [Math.min(...lats), Math.min(...longs), Math.max(...lats), Math.max(...longs)], padding }
}

/** How an opened block or parking spot is framed: close up, a closer view kept. */
export const pointFocus = ({ lat, long }: Point, padding: Padding): MapFocus => ({
  center: [lat, long],
  minZoom: ENTITY_FOCUS_ZOOM,
  padding,
})
