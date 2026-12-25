import { expect, test } from 'vitest'
import { sideBySide } from './sideBySide'

test('three tiles stand side by side while each holds the label', () => {
  expect(sideBySide(360 - 32, 80)).toBe(true)
  expect(sideBySide(402 - 32, 83 * 1.118)).toBe(true)
  expect(sideBySide(640, 80 * 2)).toBe(true)
})

test('they stand below each other once the label is wider than a tile', () => {
  expect(sideBySide(320 - 32, 80)).toBe(false)
  // "Contributions" one text size above the default on an iPhone 393 wide: it broke in the middle of the word.
  expect(sideBySide(393 - 32, 83 * 1.118)).toBe(false)
  expect(sideBySide(640, 80 * 3.1)).toBe(false)
})
