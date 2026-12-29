import { expect, test } from 'vitest'
import { cellsOf } from './cells'

const links = (...keys: string[]) =>
  keys.map((key) => ({ key, kind: 'route' as const, name: key, onPress: () => undefined }))

test('only the ends of the card are its first and its last row', () => {
  expect(cellsOf(links('a', 'b', 'c')).map(({ first, last }) => [first, last])).toEqual([
    [true, false],
    [false, false],
    [false, true],
  ])
})

test('a single row is both ends', () => {
  expect(cellsOf(links('a'))).toMatchObject([{ first: true, last: true }])
})
