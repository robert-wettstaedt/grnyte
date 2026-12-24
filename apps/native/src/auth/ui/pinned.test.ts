import { expect, test } from 'vitest'
import { pinsButton } from './pinned'

test('the button is pinned on an upright phone with text up to one and a half times the default', () => {
  expect(pinsButton(844, 1)).toBe(true)
  expect(pinsButton(500, 1.5)).toBe(true)
})

test('a phone on its side and larger text let the button scroll', () => {
  expect(pinsButton(499, 1)).toBe(false)
  expect(pinsButton(844, 1.6)).toBe(false)
})
