import type { InsertSpot } from '@grnyte/shared/topo/editor/marks'
import type { TopoPoint } from '@grnyte/shared/topo/path'
import type { Point } from '../../../../media/viewer/page/zoom'
import type { Drawing, DrawnLine } from '../../../drawing/draw'
import { REACH } from '../../../drawing/hit'
import { sampled, toSegment } from '../../../drawing/path'

// On the UI thread, inside the gesture. Constants in this order, as in `media/viewer/page/zoom.ts`.

/** What a finger takes hold of: to place a point, or a point, a + or the selected line. */
export type Grab =
  { afterId: string; kind: 'insert'; x: number; y: number } | { id: string; kind: 'point' } | { kind: 'line' | 'place' }

/** What can be taken hold of, in dp from the middle of the photo at fit. */
export interface Targets {
  /** Points along the selected line. */
  line: Point[]
  /** A kind is on: every finger places. */
  placing: boolean
  points: (Point & { id: string })[]
  /** Where a + stands. `x` and `y` are its place, `at` the same as shares of the photo. */
  spots: (Point & { afterId: string; at: Point })[]
}

export const NOTHING: Targets = { line: [], placing: false, points: [], spots: [] }

/** The line is long and its points lie on it: it takes less. */
const LINE_REACH = 12

const away = (a: Point, b: Point) => {
  'worklet'
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** What a finger at `point` takes hold of, or nothing. `scale` is how much larger than at fit the photo is seen. */
export const grabbed = (targets: Targets, point: Point, scale: number): Grab | undefined => {
  'worklet'
  if (targets.placing) return { kind: 'place' }
  let nearest = REACH / scale
  let grab: Grab | undefined
  for (const each of targets.points) {
    const distance = away(point, each)
    if (distance > nearest) continue
    nearest = distance
    grab = { id: each.id, kind: 'point' }
  }
  // After the points, and as near is enough: a + is drawn over them.
  for (const spot of targets.spots) {
    const distance = away(point, spot)
    if (distance > nearest) continue
    nearest = distance
    grab = { afterId: spot.afterId, kind: 'insert', x: spot.at.x, y: spot.at.y }
  }
  if (grab != null) return grab
  for (let i = 0; i + 1 < targets.line.length; i++) {
    if (toSegment(point, targets.line[i], targets.line[i + 1]) <= LINE_REACH / scale) return { kind: 'line' }
  }
  return undefined
}

/** What can be taken hold of in `drawing`: the selected `line`, its `points` and the + between them. */
export function targetsOf(
  { dp, drawn }: Drawing,
  line: DrawnLine | undefined,
  points: readonly TopoPoint[],
  spots: readonly InsertSpot[],
  placing: boolean,
): Targets {
  const at = ({ x, y }: Point) => ({ x: (x - 0.5) * drawn.width, y: (y - 0.5) * drawn.height })
  return {
    line:
      line == null
        ? []
        : sampled(line.d).map(({ x, y }) => ({ x: x / dp - drawn.width / 2, y: y / dp - drawn.height / 2 })),
    placing,
    points: points.map((point) => ({ id: point.id, ...at(point) })),
    spots: spots.map(({ afterId, x, y }) => ({ afterId, at: { x, y }, ...at({ x, y }) })),
  }
}
