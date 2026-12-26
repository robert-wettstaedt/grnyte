import { expect, test } from 'vitest'
import { splitAlpha } from './splitAlpha'

test('a see-through color becomes a solid one and how much of it shows', () => {
  expect(splitAlpha('#ebebf599')).toEqual(['#ebebf5', 0.6])
  expect(splitAlpha('#ebebf5ff')).toEqual(['#ebebf5', 1])
  expect(splitAlpha('#ebebf5')).toEqual(['#ebebf5', 1])
  expect(splitAlpha('#fff')).toEqual(['#fff', 1])
  expect(splitAlpha('white')).toEqual(['white', 1])
})
