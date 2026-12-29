import { expect, test } from 'vitest'
import { arrivals } from './arrivals'

test('nothing moves while the place opens', () => {
  expect(arrivals(['a', 'b'], [])).toBeUndefined()
})

test('nothing moves while the rows stay as they are', () => {
  expect(arrivals(['a', 'b'], ['a', 'b'])).toBeUndefined()
})

test('a new row arrives, wherever it stands', () => {
  expect(arrivals(['new', 'a', 'b'], ['a', 'b'])).toEqual(new Set(['new']))
  expect(arrivals(['a', 'b', 'new'], ['a', 'b'])).toEqual(new Set(['new']))
})

test('rows move without an arrival when one goes or two change places', () => {
  expect(arrivals(['a'], ['a', 'b'])).toEqual(new Set())
  expect(arrivals(['b', 'a'], ['a', 'b'])).toEqual(new Set())
})

test('a row that goes and comes back arrives again, however soon', () => {
  expect(arrivals(['a', 'b'], ['a'])).toEqual(new Set(['b']))
})
