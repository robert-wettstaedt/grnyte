import { expect, test } from 'vitest'
import type { Cell } from '../cells'
import { indexOf, isAt, keep, offsetOf, type List } from './kept'

const HEAD = 300

/** A list of rows with these heights below its head, with `top` as the first one in view. */
function listOf(rows: Record<string, number>, top = 0): List {
  const heights = Object.values(rows)
  return {
    computeVisibleIndices: () => ({ endIndex: heights.length - 1, startIndex: top }) as never,
    getFirstItemOffset: () => HEAD,
    getLayout: (index) =>
      index < heights.length
        ? { height: heights[index]!, width: 0, x: 0, y: heights.slice(0, index).reduce((sum, each) => sum + each, 0) }
        : undefined,
    props: { data: Object.keys(rows).map((key) => ({ link: { key } }) as Cell) },
  }
}

test('a list scrolled into its rows is kept by the row at its top edge', () => {
  expect(keep(listOf({ a: 50, b: 50, c: 50 }, 1), 370)).toEqual({
    row: { head: HEAD, index: 1, key: 'b', within: 20 },
    y: 370,
  })
})

test('a list that still shows its head, or has no rows, is kept by its offset', () => {
  expect(keep(listOf({ a: 50, b: 50 }), 120)).toEqual({ y: 120 })
  expect(keep(listOf({}), 40)).toEqual({ y: 40 })
})

test('the row is found again after those above it got other heights or went', () => {
  const kept = keep(listOf({ a: 50, b: 50, c: 50 }, 1), 370)
  expect(offsetOf(listOf({ a: 80, b: 50, c: 50 }), kept)).toBe(400)
  expect(offsetOf(listOf({ b: 50, c: 50 }), kept)).toBe(320)
})

test('once the row is gone, the one in its place counts, or the last one', () => {
  const kept = keep(listOf({ a: 50, b: 50, c: 50 }, 1), 370)
  expect(offsetOf(listOf({ a: 80, c: 50 }), kept)).toBe(400)
  expect(offsetOf(listOf({ a: 80 }), kept)).toBe(320)
  expect(indexOf(['a', 'c'], kept.row!)).toBe(1)
  expect(indexOf(['a'], kept.row!)).toBe(0)
})

test('before the rows are known their former index and offset count', () => {
  const kept = keep(listOf({ a: 50, b: 50 }, 1), 370)
  expect(indexOf([], kept.row!)).toBe(1)
  expect(offsetOf(listOf({}), kept)).toBe(370)
})

test('a list left at its head goes to its offset, and an unknown one to its top', () => {
  expect(offsetOf(listOf({ a: 50 }), { y: 120 })).toBe(120)
  expect(offsetOf(listOf({ a: 50 }))).toBe(0)
})

test('a list stands where it was sent, also by an earlier call, or at the end of what it holds so far', () => {
  const at = (y: number, height = 2000) => ({
    contentOffset: { x: 0, y },
    contentSize: { height, width: 0 },
    layoutMeasurement: { height: 500, width: 0 },
  })
  expect(isAt(at(400.4), [400])).toBe(true)
  expect(isAt(at(400), [400, 422])).toBe(true)
  expect(isAt(at(100, 600), [400])).toBe(true)
  expect(isAt(at(0, 300), [400])).toBe(true)
  expect(isAt(at(460), [400, 422])).toBe(false)
})
