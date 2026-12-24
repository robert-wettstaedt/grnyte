import { expect, test } from 'vitest'
import { dragged } from './dragged'

const from = { pageX: 100, pageY: 500 }

test('a press that moves in any direction is a drag', () => {
  expect(dragged(from, { pageX: 100, pageY: 344 })).toBe(true)
  expect(dragged(from, { pageX: 16, pageY: 500 })).toBe(true)
  expect(dragged(from, { pageX: 103, pageY: 504 })).toBe(false)
})

test("a screen reader's press, which has no position, is not", () => {
  expect(dragged(from, {})).toBe(false)
  expect(dragged({}, {})).toBe(false)
})
