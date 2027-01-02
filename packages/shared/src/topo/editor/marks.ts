import type { TopoPoint } from '#topo/path'

/** Where a + stands along a line, and the point a press on it adds one after. */
export interface InsertSpot {
  afterId: string
  x: number
  y: number
}

/** The middle of each stretch of the climb. None lies between two start holds. */
export function insertSpots(points: readonly TopoPoint[]): InsertSpot[] {
  return points.slice(1).flatMap((next, index) => {
    const point = points[index]
    if (point.type === 'top' || next.type === 'start') return []
    return [{ afterId: point.id, x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 }]
  })
}

/** The places where more than one point lies: a hold that lines share. */
export function sharedHolds(lines: readonly { points: readonly TopoPoint[] }[]): { x: number; y: number }[] {
  const places = new Map<string, { count: number; x: number; y: number }>()
  for (const { x, y } of lines.flatMap((line) => line.points)) {
    const key = `${x.toFixed(4)},${y.toFixed(4)}`
    const place = places.get(key)
    if (place == null) places.set(key, { count: 1, x, y })
    else place.count += 1
  }
  return [...places.values()].filter((place) => place.count > 1).map(({ x, y }) => ({ x, y }))
}
