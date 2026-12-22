import { fromMercator, toMercator } from '#geo/mercator'

/** A position as [longitude, latitude] in degrees, the GeoJSON order. */
export type LonLat = [number, number]

/** From an outline to the blocks in it, in metres: fixed on the ground, or it would shrink and grow against the map in a
 *  zoom. Each kind keeps clear of the outlines it holds, and a sector's of its block markers from `BLOCK_LABEL_ZOOM`. */
const HULL_PAD = { area: 140, areaOfAreas: 190, sector: 90 }

/** Even-odd: whether the closed `ring` holds the point. */
export const holds = (ring: LonLat[], [x, y]: LonLat): boolean =>
  ring.slice(1).filter(([bx, by], i) => {
    const [ax, ay] = ring[i]
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax
  }).length %
    2 ===
  1

/** What an area or sector draws around the spots of its blocks: the middle is always inside the outline, and `lone`
 *  says they all sit on one spot. */
export function outlineOf(spots: LonLat[], type: null | string, holdsAreas?: boolean) {
  const kind = type === 'sector' ? ('sector' as const) : ('area' as const)
  const centre: LonLat = [
    spots.reduce((sum, [long]) => sum + long, 0) / spots.length,
    spots.reduce((sum, [, lat]) => sum + lat, 0) / spots.length,
  ]
  return { centre, hull: hullOf(spots, hullPad(kind, holdsAreas)), kind, lone: new Set(spots.map(String)).size === 1 }
}

export const hullPad = (kind: 'area' | 'sector', holdsAreas = false) =>
  HULL_PAD[kind === 'area' && holdsAreas ? 'areaOfAreas' : kind]

const CIRCLE_STEPS = 32

type Corner = [x: number, y: number]

const cross = (o: Corner, a: Corner, b: Corner) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

/** Andrew's monotone chain: the convex hull, counter-clockwise, without the closing point. */
const convexHull = (points: Corner[]): Corner[] => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: Corner[]) => {
    const chain: Corner[] = []
    for (const p of list) {
      while (chain.length >= 2 && cross(chain[chain.length - 2], chain[chain.length - 1], p) <= 0) chain.pop()
      chain.push(p)
    }
    chain.pop()
    return chain
  }
  return [...half(sorted), ...half(sorted.reverse())]
}

const circle = Array.from({ length: CIRCLE_STEPS }, (_, i) => {
  const a = (2 * Math.PI * i) / CIRCLE_STEPS
  return [Math.cos(a), Math.sin(a)]
})

/** The convex hull of `points` grown by `padMetres` on every side, as a closed ring: one point gives a circle, two give
 *  a capsule. Empty for no points. */
export function hullOf(points: LonLat[], padMetres: number): LonLat[] {
  const grown: Corner[] = []
  const centres: Corner[] = points.map(toMercator)
  // Only the outer ones: a region repeats this for thousands of points on every sync.
  for (const [x, y] of centres.length > 1 ? convexHull(centres) : centres) {
    // Web Mercator stretches distances by 1 / cos(lat).
    const r = padMetres / Math.cos((fromMercator([x, y])[1] * Math.PI) / 180)
    for (const [dx, dy] of circle) grown.push([x + r * dx, y + r * dy])
  }
  if (grown.length === 0) return []
  const corners = convexHull(grown)
  return [...corners, corners[0]].map(fromMercator)
}
