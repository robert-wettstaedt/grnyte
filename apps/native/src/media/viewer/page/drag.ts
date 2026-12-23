// On the UI thread, inside the gestures, as in `zoom.ts`.

const DISTANCE = 120
/** How far a throw carries on, in seconds of its speed: a scroll view's fast deceleration. */
const CARRY = 0.099
const RESISTANCE = 0.4

/** Whether a photo let go at `moved` ends far enough out to close, a throw back towards the middle taken off. */
export const leaves = (moved: number, velocity: number): boolean => {
  'worklet'
  return (moved + velocity * CARRY) * Math.sign(moved) > DISTANCE
}

/** `value` moved by `change`, which counts for less past `limit` from the middle. */
export const resisted = (value: number, change: number, limit: number): number => {
  'worklet'
  const next = value + change
  const edge = Math.max(limit, Math.abs(value)) * Math.sign(next)
  return Math.abs(next) <= Math.abs(edge) ? next : edge + (next - edge) * RESISTANCE
}
