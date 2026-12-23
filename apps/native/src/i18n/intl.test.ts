import { formatList } from '@grnyte/shared/i18n/list'
import { formatDay, formatUploadedAt } from '@grnyte/shared/i18n/relativeTime'
import { expect, it } from 'vitest'

// Hermes has none of these. They go before the import, so what the tests format with is the polyfill.
const MISSING = ['ListFormat', 'Locale', 'PluralRules', 'RelativeTimeFormat'] as const
const native = MISSING.map((name) => Intl[name])
for (const name of MISSING) Reflect.deleteProperty(Intl, name)
await import('./intl')

const now = new Date(2026, 4, 21, 12).getTime()

it('fills in every API Hermes lacks', () => {
  MISSING.forEach((name, index) => {
    expect(Intl[name]).toBeTypeOf('function')
    expect(Intl[name]).not.toBe(native[index])
  })
})

it.each([
  ['en', 'Ann, Bo, and Cy', '3 minutes ago', 'yesterday', 'one'],
  ['de', 'Ann, Bo und Cy', 'vor 3 Minuten', 'gestern', 'one'],
])('formats in %s as the web app does', (locale, list, minutes, yesterday, one) => {
  expect(formatList(['Ann', 'Bo', 'Cy'], locale)).toBe(list)
  expect(formatUploadedAt(now - 3 * 60_000, now, locale, '')).toBe(minutes)
  expect(formatDay(Date.UTC(2026, 4, 20), now, locale)).toBe(yesterday)
  expect(new Intl.PluralRules(locale).select(1)).toBe(one)
  expect(new Intl.PluralRules(locale).select(2)).toBe('other')
})
