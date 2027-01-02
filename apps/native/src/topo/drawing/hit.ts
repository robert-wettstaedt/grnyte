import type { Point } from '../../media/viewer/page/zoom'
import type { Drawing } from './draw'
import { sampled, toSegment } from './path'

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

  const line = nearestLine(drawing, point, reach)
  if (line == null) return marked
  return line === marked ? undefined : line
}

/** `tapped` for a tap at `point` from the photo's middle in dp, with the photo zoomed by `scale`. */
export function tappedAt(drawing: Drawing | undefined, point: Point, scale: number, marked: number | undefined) {
  if (drawing == null) return marked
  return tapped(drawing, inDrawing(drawing, point), (REACH * drawing.dp) / scale, marked)
}

/** The line that a tap at `point` means, as `tappedAt` takes it, or none on the bare photo. */
export const lineAt = (drawing: Drawing, point: Point, scale: number) =>
  nearestLine(drawing, inDrawing(drawing, point), (REACH * drawing.dp) / scale)

const inDrawing = ({ dp, drawn }: Drawing, { x, y }: Point): Point => ({
  x: (x + drawn.width / 2) * dp,
  y: (y + drawn.height / 2) * dp,
})

/** The start hold nearest to `point`, within `reach`. */
function holdAt(drawing: Drawing, point: Point, reach: number) {
  let nearest: undefined | { away: number; ids: number[] }
  for (const { ids, x, y } of drawing.holds) {
    const away = Math.hypot(point.x - x, point.y - y)
    if (away <= reach && (nearest == null || away < nearest.away)) nearest = { away, ids }
  }
  return nearest
}

/** The line, or its number, nearest to `point`. Where a line was before is not one. */
function nearestLine(drawing: Drawing, point: Point, reach: number): number | undefined {
  let nearest: undefined | { away: number; id: number }
  for (const { badge, d, ghost, id } of drawing.lines) {
    if (ghost) continue
    const toBadge = badge == null ? Infinity : Math.hypot(point.x - badge.x, point.y - badge.y) - badge.r
    const away = Math.min(toLine(point, d), toBadge)
    if (away <= reach && (nearest == null || away < nearest.away)) nearest = { away, id }
  }
  return nearest?.id
}

function toLine(point: Point, d: string): number {
  const points = sampled(d)
  if (points.length === 1) return Math.hypot(point.x - points[0].x, point.y - points[0].y)
  let nearest = Infinity
  for (let i = 0; i + 1 < points.length; i++) nearest = Math.min(nearest, toSegment(point, points[i], points[i + 1]))
  return nearest
}
