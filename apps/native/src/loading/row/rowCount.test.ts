import { expect, test } from 'vitest'
import { rowCount } from './rowCount'

test('a known count sets the rows', () => {
  expect(rowCount(5, 60, 800)).toBe(5)
})

test('more rows than fit are cut to one screen', () => {
  expect(rowCount(200, 60, 800)).toBe(13)
})

test('an unknown count draws three rows', () => {
  expect(rowCount(undefined, 60, 800)).toBe(3)
})

test('a known count of zero draws nothing', () => {
  expect(rowCount(0, 60, 800)).toBe(0)
})

test('a screen shorter than one row still draws one', () => {
  expect(rowCount(4, 60, 40)).toBe(1)
})
