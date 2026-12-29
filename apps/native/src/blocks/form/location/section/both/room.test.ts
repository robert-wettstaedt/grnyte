import { expect, it } from 'vitest'
import { edgesOf, firstIsAbove } from './room'

// The camera ignores edges that leave less than 44 points (`side` in `map/camera/view.ts`).
it.each([
  [0.8, 144, 50],
  [1, 144, 50],
  [2, 288, 148],
  [3, 288, 148],
])('leaves room between the names at text scale %d', (scale, height, free) => {
  const [top, , bottom] = edgesOf(scale)(320)
  expect(height - top - bottom).toBeGreaterThanOrEqual(free)
})

it('keeps a quarter of the width free on each side, for half a name', () => {
  const [, right, , left] = edgesOf(1)(320)
  expect([left, right]).toEqual([80, 80])
})

it('names the northern one above, whichever comes first', () => {
  const north = { x: 200, y: 40 }
  const south = { x: 100, y: 90 }
  expect(firstIsAbove([north, south])).toBe(true)
  expect(firstIsAbove([south, north])).toBe(false)
})

it('names the first one above on the same height, on one spot too', () => {
  expect(
    firstIsAbove([
      { x: 1, y: 40 },
      { x: 9, y: 40 },
    ]),
  ).toBe(true)
  expect(
    firstIsAbove([
      { x: 1, y: 40 },
      { x: 1, y: 40 },
    ]),
  ).toBe(true)
})
