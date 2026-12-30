import { expect, it } from 'vitest'
import { distanceTo } from './rows.android'

/** The scroll view, from 100 to 600 on the screen. */
const VIEW = { bottom: 600, top: 100 }
const PADDING = { bottom: 40, top: 24 }

it.each([
  ['in view', { bottom: 360, top: 300 }, 0],
  ['at the top of the padding', { bottom: 184, top: 124 }, 0],
  ['at the bottom of the padding', { bottom: 560, top: 500 }, 0],
  ['above', { bottom: -140, top: -200 }, -324],
  ['cut at the top', { bottom: 150, top: 90 }, -34],
  ['below', { bottom: 960, top: 900 }, 400],
  ['with its error behind the bottom', { bottom: 580, top: 500 }, 20],
])('a row %s', (_, row, distance) => {
  expect(distanceTo(row, VIEW, PADDING)).toBe(distance)
})

it('brings a row that is higher than the view to its end, where the error stands', () => {
  expect(distanceTo({ bottom: 900, top: 200 }, VIEW, PADDING)).toBe(340)
  expect(distanceTo({ bottom: 200, top: -500 }, VIEW, PADDING)).toBe(-360)
})
