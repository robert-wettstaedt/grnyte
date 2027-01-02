import { normalizePoints, type TopoPoint } from '@grnyte/shared/topo/path'
import type { Size } from '../../../media/viewer/page/zoom'

/** How much longer than its line the window is. */
const ROOM = 1.25
/** The least of the photo's shorter side that shows: closer up the 256 px picture is blurred. */
const CLOSEST = 0.6

/** How large the whole photo lies behind a square tile, and where, so that its line shows, or without points its middle. */
export function cutOf(space: Size, points: TopoPoint[], tile: number) {
  const at = normalizePoints(points, space.width, space.height)
  const across = span(
    at.map(({ x }) => x * space.width),
    space.width,
  )
  const down = span(
    at.map(({ y }) => y * space.height),
    space.height,
  )
  const shorter = Math.min(space.width, space.height)
  const wanted = at.length === 0 ? shorter : Math.max(shorter * CLOSEST, across.length * ROOM, down.length * ROOM)
  const side = Math.min(shorter, wanted)
  const scale = tile / side
  // The window stays on the photo.
  const start = (middle: number, length: number) => Math.min(Math.max(middle - side / 2, 0), length - side)
  return {
    box: { height: space.height * scale, width: space.width * scale },
    left: -start(across.middle, space.width) * scale,
    top: -start(down.middle, space.height) * scale,
  }
}

function span(values: number[], length: number) {
  if (values.length === 0) return { length: 0, middle: length / 2 }
  const low = Math.min(...values)
  const high = Math.max(...values)
  return { length: high - low, middle: (low + high) / 2 }
}
