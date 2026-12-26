import { DECAY, SWING } from '../timeline'

export type Way = { x: number; y: number }

// The rock starts at this share of the finger's way, and never gets as far as this many dp.
const GIVE = 0.75
const LIMIT = 360

/** How long the return takes, in seconds. The rock is within a hundredth of a dp by then. */
export const RETURN_TAKES = 2

/** Where the rock stands under a finger that has gone `finger` from its place, in dp. It follows less the further it goes. */
export function follow(finger: Way) {
  'worklet'
  const share = (GIVE * LIMIT) / (LIMIT + GIVE * Math.hypot(finger.x, finger.y))
  return { x: finger.x * share, y: finger.y * share }
}

/** The finger's way that holds the rock at `place`: the inverse of `follow`, which has no answer at the limit. */
export function pulledTo(place: Way) {
  'worklet'
  const far = Math.hypot(place.x, place.y)
  const near = Math.min(far, 340)
  const share = far === 0 ? 0 : (LIMIT * near) / (GIVE * (LIMIT - near)) / far
  return { x: place.x * share, y: place.y * share }
}

/** One axis of the way back, seconds after the rock was let go: the landing's spring. With reduced motion it passes nothing. */
export function returned(from: number, speed: number, since: number, reduced: boolean) {
  'worklet'
  if (since >= RETURN_TAKES) return 0
  if (reduced) return Math.exp(-8.5 * since) * from * (1 + 8.5 * since)
  const swung = ((speed + DECAY * from) / SWING) * Math.sin(SWING * since)
  return Math.exp(-DECAY * since) * (from * Math.cos(SWING * since) + swung)
}
