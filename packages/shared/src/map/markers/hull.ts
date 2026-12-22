import { fromMercator, toMercator } from '#geo/mercator'
import { CROWDED_USUAL_ZOOMS, fade, SECTOR_ZOOMS, type Zooms } from '#map/markers/fade'
import { MARKER_OUTLINE_WIDTH, MARKER_SIZE, PREVIEW_DOT_SIZE } from '#map/markers/look'

/** A position as [longitude, latitude] in degrees, the GeoJSON order. */
export type LonLat = [number, number]

// Below the 10th-percentile gap between neighbouring blocks in the seeded regions (54 m). `hullGrowth` adds the rest.
export const HULL_PAD_METRES = 40

/** Free space between an outline and what it holds, in pixels or points. */
const HULL_GAP = 8

const CIRCLE_STEPS = 32

/** An outline grown by `HULL_PAD_METRES`. */
export interface Hull {
  /** For each point of `ring` the direction, one long, in which it moves when the outline grows. */
  out: [number, number][]
  /** Closed. */
  ring: LonLat[]
}

type Corner = [x: number, y: number, ...rest: number[]]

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

/** How much further out an outline draws at `zoom`, in pixels, so it stays clear of the markers and outlines in it:
 *  they keep their size on screen while `pad`, its padding in metres as pixels, shrinks. */
export function hullGrowth(kind: 'area' | 'sector', zoom: number, zooms: Zooms, pad: number): number {
  const full = fade('outline', zoom, zooms)
  const blocks = 1 - fade('marker', zoom, { ...SECTOR_ZOOMS, fullFrom: 0 })
  const block = PREVIEW_DOT_SIZE / 2 + blocks * (MARKER_SIZE.block / 2 + MARKER_OUTLINE_WIDTH - PREVIEW_DOT_SIZE / 2)
  if (kind === 'sector') return full * Math.max(0, block + HULL_GAP - pad)

  const sectors = 1 - fade('marker', zoom, { ...zooms, fullFrom: 0 })
  const sectorOutline = fade('outline', zoom, SECTOR_ZOOMS) * Math.max(0, block + HULL_GAP - pad)
  const sectorMarker = sectors * (MARKER_SIZE.sector / 2 + MARKER_OUTLINE_WIDTH) - pad
  const growth = Math.max(sectorOutline, sectorMarker) + HULL_GAP
  if (!zooms.holdsAreas) return full * growth

  const areaOutline = hullGrowth('area', zoom, CROWDED_USUAL_ZOOMS, pad)
  return full * Math.max(growth, areaOutline + fade('outline', zoom, CROWDED_USUAL_ZOOMS) * HULL_GAP)
}

/** The convex hull of `points` grown by `padMetres` on every side: one point gives a circle, two give a capsule. Empty
 *  for no points. */
export function hullOf(points: LonLat[], padMetres = HULL_PAD_METRES): Hull {
  const grown: Corner[] = []
  const centres: Corner[] = points.map(toMercator)
  // Only the outer ones: a region repeats this for thousands of points on every sync.
  for (const [x, y] of centres.length > 1 ? convexHull(centres) : centres) {
    // Web Mercator stretches distances by 1 / cos(lat).
    const r = padMetres / Math.cos((fromMercator([x, y])[1] * Math.PI) / 180)
    for (const [dx, dy] of circle) grown.push([x + r * dx, y + r * dy, dx, dy])
  }
  if (grown.length === 0) return { out: [], ring: [] }
  const corners = convexHull(grown)
  const closed = [...corners, corners[0]]
  return { out: closed.map(([, , dx, dy]) => [dx, dy]), ring: closed.map(([x, y]) => fromMercator([x, y])) }
}
