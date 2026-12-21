import { formatCompactCount } from '#i18n/count'
import { expect, it } from 'vitest'

it.each([
  [999, '999'],
  [1_100, '1.1K'],
  [11_000, '11K'],
])('writes %i as %s', (count, text) => {
  expect(formatCompactCount(count)).toBe(text)
})

it('reads as the English compact format of `Intl`, which Hermes on iOS lacks', () => {
  const compact = new Intl.NumberFormat('en', { maximumFractionDigits: 1, notation: 'compact' })
  const around = (middle: number) => Array.from({ length: 401 }, (_, index) => middle - 200 + index)
  const counts = [...Array(20_001).keys(), ...around(999_950), ...around(1_000_000), ...around(1_150_000)]

  expect(counts.filter((count) => formatCompactCount(count) !== compact.format(count))).toEqual([])
})
