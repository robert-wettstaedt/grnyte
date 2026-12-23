/** Milliseconds in which about two thirds of the way are gone. */
const PACE = 60

/** Where a number that runs from `at` to `to` is after `ms`: fast at first, then slower. A new `to` needs no restart. */
export function approach(at: number, to: number, ms: number): number {
  const next = to + (at - to) * Math.exp(-ms / PACE)
  return Math.abs(to - next) < 0.5 ? to : next
}
