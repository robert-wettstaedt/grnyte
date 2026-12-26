import type { Drawing } from './draw'
import { sampled, type Point } from './path'

/** A finger's half width in dp: how far from a line a tap still means it. */
export const REACH = 22

/**
 * The line that is marked after a tap at `point`, in the drawing's coordinates. `reach` is how far a tap may miss, in the
 * same. A start hold steps through its lines and then clears; a line or its number is marked, or cleared when it was.
 * A tap on the bare photo changes nothing.
 */
export function tapped(drawing: Drawing, point: Point, reach: number, marked: number | undefined): number | undefined {
  const hold = holdAt(drawing, point, Math.max(drawing.unit, reach))
  if (hold != null) return hold.ids[marked == null ? 0 : hold.ids.indexOf(marked) + 1]

  let nearest: undefined | { away: number; id: number }
  for (const { badge, d, id } of drawing.lines) {
    const toBadge = badge == null ? Infinity : Math.hypot(point.x - badge.x, point.y - badge.y) - badge.r
    const away = Math.min(toLine(point, d), toBadge)
    if (away <= reach && (nearest == null || away < nearest.away)) nearest = { away, id }
  }
  if (nearest == null) return marked
  return nearest.id === marked ? undefined : nearest.id
}

/** `tapped` for a tap at `point` from the photo's middle in dp, with the photo zoomed by `scale`. */
export function tappedAt(drawing: Drawing | undefined, point: Point, scale: number, marked: number | undefined) {
  if (drawing == null) return marked
  const { dp, drawn } = drawing
  const at = { x: (point.x + drawn.width / 2) * dp, y: (point.y + drawn.height / 2) * dp }
  return tapped(drawing, at, (REACH * dp) / scale, marked)
}

/** The start hold nearest to `point`, within `reach`. */
function holdAt(drawing: Drawing, point: Point, reach: number) {
  let nearest: undefined | { away: number; ids: number[] }
  for (const { ids, x, y } of drawing.holds) {
    const away = Math.hypot(point.x - x, point.y - y)
    if (away <= reach && (nearest == null || away < nearest.away)) nearest = { away, ids }
  }
  return nearest
}

function toLine(point: Point, d: string): number {
  const points = sampled(d)
  if (points.length === 1) return Math.hypot(point.x - points[0].x, point.y - points[0].y)
  let nearest = Infinity
  for (let i = 0; i + 1 < points.length; i++) nearest = Math.min(nearest, toSegment(point, points[i], points[i + 1]))
  return nearest
}

function toSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length))
  return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy)
}
