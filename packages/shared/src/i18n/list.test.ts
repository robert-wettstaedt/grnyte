import { formatList } from '#i18n/list'
import { expect, it } from 'vitest'

it.each([
  ['en', [], ''],
  ['en', ['Ann'], 'Ann'],
  ['en', ['Ann', 'Bo'], 'Ann and Bo'],
  ['en', ['Ann', 'Bo', 'Cy'], 'Ann, Bo, and Cy'],
  ['de', ['Ann', 'Bo'], 'Ann und Bo'],
  ['de', ['Ann', 'Bo', 'Cy'], 'Ann, Bo und Cy'],
])('joins names in %s: %j', (locale, names, text) => {
  expect(formatList(names, locale)).toBe(text)
})
