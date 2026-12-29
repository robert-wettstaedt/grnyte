import { expect, test } from 'vitest'
import { longestNote } from './rating'

test('the row keeps room for the longest note, with what stands before it', () => {
  expect(longestNote()).toBe('Classic: One of the best around. Worth travelling for.')
  expect(longestNote(true)).toBe('Optional. Classic: One of the best around. Worth travelling for.')
})
