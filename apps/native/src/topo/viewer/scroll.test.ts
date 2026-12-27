import { expect, test } from 'vitest'
import { scrollFor } from './scroll'

test('a marked row is scrolled to only when it is not whole in view', () => {
  const row = { height: 48, y: 480 }
  expect(scrollFor(row, 0, 300)).toBe(228)
  expect(scrollFor(row, 300, 300)).toBeUndefined()
  expect(scrollFor(row, 500, 300)).toBe(480)
  // Before the list is measured.
  expect(scrollFor(row, 0, 0)).toBe(480)
})

test('a row taller than the list is scrolled to its top, never past it', () => {
  const row = { height: 400, y: 480 }
  expect(scrollFor(row, 0, 300)).toBe(480)
  expect(scrollFor(row, 480, 300)).toBeUndefined()
})
