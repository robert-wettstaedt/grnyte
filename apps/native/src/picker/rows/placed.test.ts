import { expect, test } from 'vitest'
import { inOrder, placedFor } from './placed'

const rows = (...keys: string[]) => new Map(keys.map((key) => [key, key.toUpperCase()]))

test('rows stand in the order they are given at first', () => {
  const placed = placedFor(undefined, 'level', ['b', 'a'])
  expect(inOrder(placed, rows('a', 'b'))).toEqual(['B', 'A'])
})

test('a row that arrives later follows the ones that are shown, wherever it sorts', () => {
  const first = placedFor(undefined, 'level', ['b', 'c'])
  const then = placedFor(first, 'level', ['a', 'b', 'c'])
  expect(inOrder(then, rows('a', 'b', 'c'))).toEqual(['B', 'C', 'A'])
})

test('a row that left is not shown, and comes back to its place', () => {
  const first = placedFor(undefined, 'level', ['a', 'b', 'c'])
  const without = placedFor(first, 'level', ['a', 'c'])
  expect(inOrder(without, rows('a', 'c'))).toEqual(['A', 'C'])
  const back = placedFor(without, 'level', ['c', 'b', 'a'])
  expect(inOrder(back, rows('a', 'b', 'c'))).toEqual(['A', 'B', 'C'])
})

test('another level or search text places the rows anew', () => {
  const first = placedFor(undefined, 'level', ['b', 'c'])
  const next = placedFor(first, 'level\nmoss', ['c', 'b'])
  expect(inOrder(next, rows('b', 'c'))).toEqual(['C', 'B'])
})

test('the same rows again are the same placing, so nothing renders for it', () => {
  const first = placedFor(undefined, 'level', ['a', 'b'])
  expect(placedFor(first, 'level', ['b', 'a'])).toBe(first)
})
