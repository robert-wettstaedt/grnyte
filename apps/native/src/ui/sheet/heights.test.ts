import { expect, test } from 'vitest'
import { heightsOf, held, moved, nextOf, restOf, roomAbove, shownAbove } from './heights'

const WINDOW = { bottom: 34, height: 800, top: 60 }
const HEIGHTS = heightsOf(70, WINDOW)

test('the grip alone, about a third of the window, more than half of it, and all below the top inset', () => {
  expect(HEIGHTS).toEqual([104, 288, 480, 740])
})

test('heights stay in order in a window too low for them', () => {
  expect(heightsOf(70, { bottom: 0, height: 150, top: 0 })).toEqual([70, 70, 90, 150])
  expect(heightsOf(200, { bottom: 0, height: 150, top: 0 })).toEqual([150, 150, 150, 150])
})

test('between its ends a sheet follows the finger, past them less and less', () => {
  expect(held(HEIGHTS, 400)).toBe(400)
  const above = held(HEIGHTS, 840)
  expect(above).toBeGreaterThan(740)
  expect(above).toBeLessThan(800)
  expect(held(HEIGHTS, 940) - above).toBeLessThan(above - 740)
  expect(held(HEIGHTS, 54)).toBeGreaterThan(54)
  expect(held(HEIGHTS, 54)).toBeLessThan(104)
})

test('let go at rest, a sheet goes to the nearest height', () => {
  expect(restOf(HEIGHTS, 150, 0)).toBe(0)
  expect(restOf(HEIGHTS, 250, 0)).toBe(1)
  expect(restOf(HEIGHTS, 400, 0)).toBe(2)
  expect(restOf(HEIGHTS, 700, 0)).toBe(3)
})

test('thrown, it goes one height further at most', () => {
  expect(restOf(HEIGHTS, 150, 0.5)).toBe(1)
  expect(restOf(HEIGHTS, 150, 5)).toBe(1)
  // From the top, a throw down ends at the tall height, not at the lowest.
  expect(restOf(HEIGHTS, 700, -5)).toBe(2)
})

test('let go near the middle while still moving a little, it stays there', () => {
  expect(restOf(HEIGHTS, 300, -0.3)).toBe(1)
})

test('the handle steps up and from the top to the lowest', () => {
  expect([0, 1, 2, 3].map(nextOf)).toEqual([1, 2, 3, 0])
})

test('the room above ends at the sheet, and a sheet above the tall height counts as there', () => {
  expect(roomAbove(HEIGHTS, 104, 800)).toBe(696)
  expect(roomAbove(HEIGHTS, 200, 800)).toBe(600)
  expect(roomAbove(HEIGHTS, 740, 800)).toBe(320)
  // Pulled below its lowest, the room does not grow.
  expect(roomAbove(HEIGHTS, 80, 800)).toBe(696)
})

test('a photo as wide as the window only moves up, until the room is too low for it', () => {
  // 400 wide and 4:3: 300 high, in a room 600 high.
  const laid = { height: 600, width: 400 }
  expect(moved(laid, 600, 4 / 3)).toEqual({ scale: 1, translateY: 0 })
  expect(moved(laid, 400, 4 / 3)).toEqual({ scale: 1, translateY: -100 })
  expect(moved(laid, 150, 4 / 3)).toEqual({ scale: 0.5, translateY: -225 })
})

test('a tall photo shrinks and grows with the room', () => {
  const laid = { height: 400, width: 400 }
  expect(moved(laid, 200, 1 / 2)).toEqual({ scale: 0.5, translateY: -100 })
  expect(moved(laid, 600, 1 / 2)).toEqual({ scale: 1.5, translateY: 100 })
  expect(moved(laid, 200, undefined)).toEqual({ scale: 0.5, translateY: -100 })
})

test('what stands above fades out between the tall height and the full one', () => {
  expect(shownAbove(HEIGHTS, 288)).toBe(1)
  expect(shownAbove(HEIGHTS, 480)).toBe(1)
  expect(shownAbove(HEIGHTS, 610)).toBe(0.5)
  expect(shownAbove(HEIGHTS, 740)).toBe(0)
  expect(shownAbove([70, 70, 150, 150], 150)).toBe(1)
})
