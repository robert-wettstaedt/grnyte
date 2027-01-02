import type { Point } from '../../media/viewer/page/zoom'

const numbers = (text: string) => text.match(/-?\d+(\.\d+)?(e-?\d+)?/g)?.map(Number) ?? []

/** Points along a line of the path model: `M x,y` then either `L` points or `C` curves. */
export function sampled(d: string): Point[] {
  const [x, y, ...rest] = numbers(d)
  if (y == null) return []
  const points = [{ x, y }]
  if (!d.includes('C')) {
    for (let i = 0; i + 1 < rest.length; i += 2) points.push({ x: rest[i], y: rest[i + 1] })
    return points
  }
  for (let i = 0; i + 5 < rest.length; i += 6) {
    const from = points[points.length - 1]
    const [ax, ay, bx, by, toX, toY] = rest.slice(i, i + 6)
    for (let step = 1; step <= STEPS; step++) {
      const t = step / STEPS
      const u = 1 - t
      points.push({
        x: u * u * u * from.x + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * toX,
        y: u * u * u * from.y + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * toY,
      })
    }
  }
  return points
}
const STEPS = 8

/** How long a line of the path model is, in its own units. */
export const lengthOf = (d: string) =>
  sampled(d).reduce(
    (sum, { x, y }, index, points) => sum + (index ? Math.hypot(x - points[index - 1].x, y - points[index - 1].y) : 0),
    0,
  )

/** How far `point` is from the line between `a` and `b`. Gestures ask it on the UI thread. */
export const toSegment = (point: Point, a: Point, b: Point) => {
  'worklet'
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length))
  return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy)
}
