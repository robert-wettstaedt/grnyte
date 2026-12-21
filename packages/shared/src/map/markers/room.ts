import { HALF_SIZE, toMercator } from '#geo/mercator'
import type { LonLat } from '#map/markers/hull'
import { MARKER_OUTLINE_WIDTH, MARKER_SIZE } from '#map/markers/look'
import { BLOCK_ZOOM } from '#map/tiers'

/** Points between the centres of two block markers that just do not touch. */
export const MARKER_ROOM = MARKER_SIZE.block + 2 * MARKER_OUTLINE_WIDTH + 1
/** From here every block is a full marker, even where some still overlap. */
export const MAX_ROOM_ZOOM = 20
/** Blocks change from dot to marker only at these steps, so a map needs one layer per step. */
const STEP = 0.5

export interface RoomBlock {
  at: LonLat
  /** Its routes. */
  count: number
  estimated: boolean
  id: number
}

/** A block not uploaded yet has a negative id, and is newer than every uploaded one. */
const age = (id: number) => (id < 0 ? Number.MAX_SAFE_INTEGER + id : id)

/** More routes first, then an exact location, then the older block, so every client picks the same one. */
const goesFirst = (a: RoomBlock, b: RoomBlock) =>
  (a.count - b.count || Number(b.estimated) - Number(a.estimated) || age(b.id) - age(a.id)) > 0

/** The zoom from which each block draws as a full marker instead of a dot: once it is clear of every block with
 *  priority over it in its `region`. It depends on the blocks alone, so panning never changes it. */
export function roomZooms(region: RoomBlock[]): number[] {
  const spots = region.map(({ at }) => toMercator(at))
  const west = region.map((_, i) => i).sort((a, b) => spots[a][0] - spots[b][0])
  // Two blocks further apart than this are clear of each other as soon as blocks show.
  const reach = (MARKER_ROOM * 2 * HALF_SIZE) / (256 * 2 ** BLOCK_ZOOM)
  const closest = region.map(() => Infinity)
  west.forEach((i, at) => {
    for (let next = at + 1; next < west.length && spots[west[next]][0] - spots[i][0] <= reach; next++) {
      const j = west[next]
      const gap = Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1])
      if (goesFirst(region[i], region[j])) closest[j] = Math.min(closest[j], gap)
      if (goesFirst(region[j], region[i])) closest[i] = Math.min(closest[i], gap)
    }
  })
  return closest.map((gap) => {
    const zoom = Math.log2((MARKER_ROOM * 2 * HALF_SIZE) / (256 * gap))
    // Rounding noise must not push a block that fits exactly to the next step.
    return Math.min(MAX_ROOM_ZOOM, Math.max(BLOCK_ZOOM, Math.ceil((zoom - 1e-6) / STEP) * STEP))
  })
}
