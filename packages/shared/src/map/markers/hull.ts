import { fromMercator, toMercator } from '#geo/mercator'

/** A position as [longitude, latitude] in degrees, the GeoJSON order. */
export type LonLat = [number, number]

// Below the 10th-percentile gap between neighbouring blocks in the seeded regions (54 m), and enough to clear a
// block marker from zoom 15.
export const HULL_PAD_METRES = 40

const CIRCLE_STEPS = 32

const cross = (o: LonLat, a: LonLat, b: LonLat) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

/** Andrew's monotone chain: the convex hull, counter-clockwise, without the closing point. */
const convexHull = (points: LonLat[]): LonLat[] => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: LonLat[]) => {
    const chain: LonLat[] = []
    for (const p of list) {
      while (chain.length >= 2 && cross(chain[chain.length - 2], chain[chain.length - 1], p) <= 0) chain.pop()
      chain.push(p)
    }
    chain.pop()
    return chain
  }
  return [...half(sorted), ...half(sorted.reverse())]
}

/** The convex hull of `points` grown by `padMetres` on every side, as a closed lon/lat ring: one point gives a
 *  circle, two give a capsule. Empty for no points. */
export function paddedHull(points: LonLat[], padMetres = HULL_PAD_METRES): LonLat[] {
  const grown: LonLat[] = []
  const centres = points.map(toMercator)
  // Only the outer ones: a region repeats this for thousands of points on every sync.
  for (const [x, y] of centres.length > 1 ? convexHull(centres) : centres) {
    // Web Mercator stretches distances by 1 / cos(lat).
    const r = padMetres / Math.cos((fromMercator([x, y])[1] * Math.PI) / 180)
    for (let i = 0; i < CIRCLE_STEPS; i++) {
      const a = (2 * Math.PI * i) / CIRCLE_STEPS
      grown.push([x + r * Math.cos(a), y + r * Math.sin(a)])
    }
  }
  if (grown.length === 0) return []
  const ring = convexHull(grown).map(fromMercator)
  return [...ring, ring[0]]
}
