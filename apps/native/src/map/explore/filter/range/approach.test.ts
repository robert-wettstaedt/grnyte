import { expect, test } from 'vitest'
import { approach } from './approach'

/** Runs at 60 frames a second and returns every number on the way. */
function run(from: number, to: number) {
  const seen = [from]
  while (seen.at(-1) !== to && seen.length < 1000) seen.push(approach(seen.at(-1)!, to, 1000 / 60))
  return seen
}

test('a count runs to its number without passing it, up and down', () => {
  const down = run(8218, 347)
  expect(down).toEqual(down.toSorted((a, b) => b - a))
  expect(down.at(-1)).toBe(347)
  const up = run(0, 12)
  expect(up).toEqual(up.toSorted((a, b) => a - b))
  expect(up.at(-1)).toBe(12)
})

test('even the whole region is counted within 0.7 seconds', () => {
  expect(run(0, 10_000).length).toBeLessThan(42)
})

test('it covers the same way in few long frames as in many short ones', () => {
  expect(approach(1000, 0, 32)).toBeCloseTo(approach(approach(1000, 0, 16), 0, 16))
})
