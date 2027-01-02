import type { TopType } from '#entities/guidebook/topo/schema'
import { convertPathToPoints, serializePoints, type TopoPoint } from '#topo/path'

/** A route's line while it is being drawn: the editable counterpart of a `topo_routes` row. */
export interface EditLine {
  /** The stored path text as synced; absent on a line drawn in this session. */
  path?: string
  points: TopoPoint[]
  routeFk: number
  topType: TopType
}

/** One route's change in a save: the stored line the editor captured and the line to store, null for none. */
export interface LineChange {
  line: LineValue | null
  routeFk: number
  was: LineValue | null
}

/** A route's line as a conflict compares it: what a save would store, no point ids. */
export type LineValue = Omit<SavedLine, 'routeFk'>

/** Which kind of point the next surface tap places (undefined = not placing). */
export type PointType = 'middle' | 'start' | 'top'

/** A drawn line as a save serializes it. */
export interface SavedLine {
  path: string
  routeFk: number
  topType: TopType
}

export const MAX_STARTS = 2

/** Lives as long as the editor is open, never stored. */
export const newPointId = (): string => String(Math.random())

export const cloneLines = (lines: EditLine[]): EditLine[] =>
  lines.map((line) => ({ ...line, points: line.points.map((point) => ({ ...point })) }))

export const drawn = (lines: EditLine[]) => lines.filter((line) => line.points.length > 0)

export const lineWith = (lines: EditLine[], pointId: string) =>
  lines.find((line) => line.points.some((point) => point.id === pointId))

export const pointIn = (lines: EditLine[], pointId: string) =>
  lineWith(lines, pointId)?.points.find((point) => point.id === pointId)

/** Puts `next` in the route's place (appended when absent), or drops its line when `next` is undefined. */
export const replaceLine = (lines: EditLine[], routeFk: number, next: EditLine | undefined) => {
  const at = lines.findIndex((line) => line.routeFk === routeFk)
  if (next == null) {
    if (at >= 0) lines.splice(at, 1)
  } else if (at >= 0) lines[at] = next
  else lines.push(next)
}

const serialized = (line: EditLine) => serializePoints(dropAdjacentRepeats(line.points))

/** A line's stored text where it came from the server, else what a save would store. */
export const storedPath = (line: EditLine) => line.path ?? serialized(line)

export const valueOf = (line: EditLine | undefined): LineValue | undefined =>
  line == null || line.points.length === 0 ? undefined : { path: serialized(line), topType: line.topType }

export const toEditLine = (routeFk: number, { path, topType }: LineValue): EditLine => ({
  points: convertPathToPoints(path),
  routeFk,
  topType,
})

const lineSignature = (line: EditLine) => `${line.topType}:${serialized(line)}`

/** Each drawn line's signature by route, for what a save touched. */
export const lineSignatures = (lines: EditLine[]) =>
  new Map(drawn(lines).map((line) => [line.routeFk, lineSignature(line)]))

/** Order-independent signature of a topo's line set, for dirty comparison. */
export const signature = (lines: EditLine[]): string =>
  [...drawn(lines)]
    .sort((a, b) => a.routeFk - b.routeFk)
    .map((line) => `${line.routeFk}:${lineSignature(line)}`)
    .join('|')

/** A run on one place keeps its most terminal point: a line must not lose its top, a start is the lesser harm. */
const TERMINAL_RANK: Record<TopoPoint['type'], number> = { middle: 0, start: 1, top: 2 }

/** Drops a point on the very place of the one before it: the spline has no direction there. A later return stays. */
export function dropAdjacentRepeats(points: TopoPoint[]): TopoPoint[] {
  const kept: TopoPoint[] = []
  for (const point of points) {
    const previous = kept[kept.length - 1]
    if (previous != null && previous.x === point.x && previous.y === point.y) {
      if (TERMINAL_RANK[point.type] > TERMINAL_RANK[previous.type]) kept[kept.length - 1] = point
      continue
    }
    kept.push(point)
  }
  return kept
}

/** Place a new point into a line keeping the invariant [starts…, middles…, top?] and the count caps. */
export function insertByType(line: EditLine, point: TopoPoint): void {
  const at = insertionIndex(line, point.type)
  if (point.type === 'start' && at >= MAX_STARTS) return
  if (point.type === 'top' && line.points.some((p) => p.type === 'top')) {
    line.points[at] = point
    return
  }
  line.points.splice(at, 0, point)
}

function insertionIndex(line: EditLine, type: TopoPoint['type']): number {
  if (type === 'start') {
    return line.points.filter((p) => p.type === 'start').length
  }
  const topIndex = line.points.findIndex((p) => p.type === 'top')
  return topIndex >= 0 ? topIndex : line.points.length
}
