import type { TopoPoint } from '#topo/path'

/** How far a press reaches, as a share of the photo per axis. */
export interface Reach {
  x: number
  y: number
}

/** Nearest point inside the catchment. Distance is in tolerance units, so 1 is the edge on both
 *  axes and the catchment is a circle on screen rather than an ellipse. */
export function nearestWithin(
  points: readonly TopoPoint[],
  x: number,
  y: number,
  tolerance: Reach,
): TopoPoint | undefined {
  if (!(tolerance.x > 0) || !(tolerance.y > 0)) return undefined
  let best: TopoPoint | undefined
  let bestDist = 1
  for (const point of points) {
    const dist = Math.hypot((point.x - x) / tolerance.x, (point.y - y) / tolerance.y)
    if (dist < bestDist) {
      bestDist = dist
      best = point
    }
  }
  return best
}

/** A reach of `px` on the screen as shares of a photo drawn at `size` units, `pxPerUnit` pixels each. */
export function toleranceOf(px: number, pxPerUnit: number, size: { height: number; width: number }): Reach {
  if (size.width === 0 || size.height === 0) return { x: 0, y: 0 }
  return { x: px / (pxPerUnit * size.width), y: px / (pxPerUnit * size.height) }
}
