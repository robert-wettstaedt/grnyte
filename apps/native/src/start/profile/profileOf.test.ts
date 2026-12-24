import { expect, test } from 'vitest'
import { profileOf } from './profileOf'

test('a row on the device opens the app, synced or not', () => {
  expect(profileOf(true, false)).toBe('done')
  expect(profileOf(true, true)).toBe('done')
})

test('without a row, only a finished sync says the profile is missing', () => {
  expect(profileOf(false, false)).toBe('unknown')
  expect(profileOf(false, true)).toBe('missing')
})
