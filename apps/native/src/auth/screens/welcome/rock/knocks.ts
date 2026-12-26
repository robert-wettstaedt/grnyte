import { GAP, PUSH, WAVE_TAKES } from '../timeline'

/** The knocks on the rock, in seconds of the page's clock. */
export type Knocks = {
  /** When each wave that may still be on its way left. */
  at: number[]
  count: number
  last: number
  /** How much of all pushes was still to come at the last knock. They slow down at one rate, so one number holds them. */
  left: number
}

export const NO_KNOCKS: Knocks = { at: [], count: 0, last: 0, left: 0 }

/** With one more knock: it pushes the rings by one ring distance, and sends a wave unless three are on their way. */
export function knock(knocks: Knocks, now: number): Knocks {
  'worklet'
  const running = knocks.at.filter((sent) => now - sent < WAVE_TAKES)
  return {
    // The rings' shader has room for the landing's wave and three more.
    at: running.length < 3 ? [...running, now] : running,
    count: knocks.count + 1,
    last: now,
    left: knocks.left * Math.exp(-(now - knocks.last) / PUSH) + GAP,
  }
}

/** How far the rings' levels have sunk through knocks. */
export function pushed(knocks: Knocks, now: number) {
  'worklet'
  return knocks.count * GAP - knocks.left * Math.exp(-(now - knocks.last) / PUSH)
}
