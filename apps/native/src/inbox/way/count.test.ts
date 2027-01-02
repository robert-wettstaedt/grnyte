import { expect, test } from 'vitest'
import { countLabel, withUnread } from './count'

test('the badge counts to 99, and there is none at zero or before the count is known', () => {
  expect([undefined, 0, 1, 99, 100].map(countLabel)).toEqual([undefined, undefined, '1', '99', '99+'])
})

test('a screen reader hears the count after the name', () => {
  expect(withUnread('Feed', 3)).toBe('Feed, 3 unread')
  expect(withUnread('Feed', 100)).toBe('Feed, 99+ unread')
  expect(withUnread('Feed', 0)).toBe('Feed')
})
