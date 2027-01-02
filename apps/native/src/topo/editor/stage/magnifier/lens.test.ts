import { expect, test } from 'vitest'
import { LENS, lensAt } from './lens'

const ROOM = { height: 600, width: 400 }
/** In dp from the top left. */
const at = (x: number, y: number) => lensAt({ x: x - 200, y: y - 300 }, ROOM)

test('it stands above the finger, centered on it', () => {
  expect(at(200, 400)).toEqual({ left: 200 - LENS / 2, top: 400 - 28 - LENS })
})

test('near the top it stands below the finger', () => {
  expect(at(200, 169).top).toBe(9)
  expect(at(200, 167).top).toBe(195)
})

test('at the sides it stays inside', () => {
  expect(at(5, 400).left).toBe(8)
  expect(at(395, 400).left).toBe(400 - LENS - 8)
})

test('in a low room it stays inside', () => {
  expect(lensAt({ x: 0, y: 50 }, { height: 200, width: 400 }).top).toBe(200 - LENS - 8)
})
