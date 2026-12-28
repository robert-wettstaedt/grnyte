import { expect, it } from 'vitest'
import { toggled } from './tags'

it('adds a tag in the order of the list, not of the taps', () => {
  expect(toggled(['high', 'SD'], 'benchmark')).toEqual(['SD', 'benchmark', 'high'])
})

it('takes a chosen tag off', () => {
  expect(toggled(['SD', 'high'], 'SD')).toEqual(['high'])
})
