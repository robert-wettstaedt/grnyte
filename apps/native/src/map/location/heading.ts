/** A step from `was` toward `to` the short way round, so the cone glides and the compass's jitter is damped. */
export const eased = (was: number | undefined, to: number): number =>
  was == null ? to : (was + (((to - was + 540) % 360) - 180) * 0.3 + 360) % 360

/** Degrees the heading has to turn before the cone is drawn again: the compass never rests. */
const TURN = 1

export const hasTurned = (was: number | undefined, to: number): boolean =>
  was == null || Math.abs(((to - was + 540) % 360) - 180) >= TURN
