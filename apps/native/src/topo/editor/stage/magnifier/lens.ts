import type { Point, Size } from '../../../../media/viewer/page/zoom'

export const LENS = 132
/** How much larger than on the stage it shows the photo. */
export const LARGER = 2.4
/** Between it and the finger. */
const GAP = 28
/** Between it and the edges. */
const EDGE = 8

/**
 * Where its top left corner is in a `room`, for a `finger` counted from the room's middle: above it, below near the
 * top, and inside a low room even over the finger.
 */
export function lensAt(finger: Point, room: Size) {
  const x = finger.x + room.width / 2
  const y = finger.y + room.height / 2
  const above = y - GAP - LENS
  return {
    left: Math.max(EDGE, Math.min(room.width - LENS - EDGE, x - LENS / 2)),
    top: above < EDGE ? Math.min(y + GAP, room.height - LENS - EDGE) : above,
  }
}
