import { expect, it } from 'vitest'
import { knock, NO_KNOCKS, pushed } from './knocks'

it('pushes nothing without a knock', () => {
  expect(pushed(NO_KNOCKS, 12)).toBe(0)
})

it('pushes the rings on by one ring distance, fast at first', () => {
  const one = knock(NO_KNOCKS, 20)
  expect(pushed(one, 20)).toBeCloseTo(0, 12)
  expect(pushed(one, 20.45)).toBeCloseTo(0.164, 3)
  expect(pushed(one, 25)).toBeCloseTo(0.26, 4)
})

it('adds the pushes of quick knocks without a jump or a step back', () => {
  let knocks = NO_KNOCKS
  let last = 0
  for (let step = 0; step <= 700; step++) {
    const now = 20 + step / 100
    // Five knocks within the first second, each as two frames at one time.
    if (step % 20 === 0 && step < 100) {
      const before = pushed(knocks, now)
      knocks = knock(knocks, now)
      expect(pushed(knocks, now)).toBeCloseTo(before, 12)
    }
    expect(pushed(knocks, now)).toBeGreaterThanOrEqual(last - 1e-12)
    last = pushed(knocks, now)
  }
  expect(last).toBeCloseTo(1.3, 4)
})

it('sends a wave with each knock, three at a time at most', () => {
  let knocks = knock(NO_KNOCKS, 20)
  expect(knocks.at).toEqual([20])
  knocks = knock(knock(knocks, 20.3), 20.6)
  expect(knock(knocks, 20.9).at).toEqual([20, 20.3, 20.6])
  // The first has run out after 1.2 s.
  expect(knock(knocks, 21.25).at).toEqual([20.3, 20.6, 21.25])
})
