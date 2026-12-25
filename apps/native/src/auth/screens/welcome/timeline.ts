/** The clock's value from which only the rings move, in seconds. */
export const SETTLED = 12

// The landing's spring, damping ratio 0.6: how fast it decays and how fast it swings, per second.
const DECAY = 5.1
const SWING = 6.8

/** The first time at which the landing is at its place. The wave leaves then, however the spring is tuned. */
export const WAVE = (Math.PI - Math.atan(SWING / DECAY)) / SWING

/** How far the landing passes its place at most, as a share of its way. */
export const OVERSHOOT = Math.exp((-DECAY * Math.PI) / SWING)

const WAVE_TAKES = 1.2

export const NAME_RISES = 0.8
export const TAGLINE_RISES = 0.95

/** How far the wave's front has run from the logo's middle, in units of the ground. It ends at `reach`. */
export function front(time: number, reach: number) {
  'worklet'
  const share = (time - WAVE) / WAVE_TAKES
  if (share <= 0) return 0
  if (share >= 1) return reach
  return 0.1 + (reach - 0.1) * (1 - (1 - share) ** 1.5)
}

/** The logo's share of its way to its place: a spring that passes it once. */
export function land(time: number) {
  'worklet'
  if (time <= 0) return 0
  return 1 - Math.exp(-DECAY * time) * (Math.cos(SWING * time) + (DECAY / SWING) * Math.sin(SWING * time))
}

/** A text's share of its rise, which starts at `from` and takes 0.4 s. */
export function rise(time: number, from: number) {
  'worklet'
  const share = Math.min(1, Math.max(0, (time - from) / 0.4))
  return 1 - (1 - share) ** 3
}

/** Where the clock stands when the route mounts: the entrance plays only where the page opens the app without a notice. */
export function start(opensApp: boolean, endedByItself: boolean) {
  return opensApp && !endedByItself ? 0 : SETTLED
}

/** How far the rings' levels have sunk: the calm pace, and the wave's push on top. */
export function sunk(time: number) {
  'worklet'
  return 0.16 * time + (time > WAVE ? 0.6 * (1 - Math.exp(-(time - WAVE) / 0.45)) : 0)
}

/** The strength of the bright lines behind the front. */
export function wake(time: number) {
  'worklet'
  const share = (time - WAVE) / WAVE_TAKES
  return share <= 0 || share >= 1 ? 0 : 1 - share * share
}
