import { expect, test } from 'vitest'
import { tileRows } from './ascentTypes'

const shapeAt = (fontScale: number) => tileRows(fontScale).map((row) => row.map(({ type }) => type))

test('the tiles wrap as the text grows, in the same order', () => {
  expect(shapeAt(1)).toEqual([['flash', 'redpoint', 'attempt', 'repeat']])
  expect(shapeAt(1.2)).toEqual([
    ['flash', 'redpoint'],
    ['attempt', 'repeat'],
  ])
  expect(shapeAt(2)).toEqual([['flash'], ['redpoint'], ['attempt'], ['repeat']])
})
