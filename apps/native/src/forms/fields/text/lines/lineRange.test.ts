import { expect, it } from 'vitest'
import { lineRange } from './lineRange'

it.each([
  // iOS's smallest text.
  [0.823, 12, { max: 12, min: 3 }],
  [1, 12, { max: 12, min: 3 }],
  [2, 12, { max: 6, min: 3 }],
  // iOS's largest text.
  [3.1, 12, { max: 3, min: 3 }],
  // A phone on its side, where the keyboard leaves little room.
  [1, 3, { max: 3, min: 3 }],
  [1.3, 3, { max: 2, min: 2 }],
  [3.1, 3, { max: 1, min: 1 }],
  [1, 1, { max: 1, min: 1 }],
])('at text size %d, where %d fit', (fontScale, most, range) => {
  expect(lineRange(fontScale, most)).toEqual(range)
})

it.each([
  [1, 400, { max: 12, min: 3 }],
  [1, 200, { max: 6, min: 3 }],
  [2, 200, { max: 2, min: 2 }],
  [1, 74, { max: 1, min: 1 }],
  // Before the page is measured.
  [1, 0, { max: 12, min: 3 }],
])('at text size %d, on a page of %d dp', (fontScale, room, range) => {
  expect(lineRange(fontScale, 12, room)).toEqual(range)
})
