import { expect, test } from 'vitest'
import { defaultScale } from './defaultScale'

test('German starts with Fontainebleau, any other language with the V scale', () => {
  expect(defaultScale('de')).toBe('FB')
  expect(defaultScale('en')).toBe('V')
})
