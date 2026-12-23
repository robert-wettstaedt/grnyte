import { describe, expect, it } from 'vitest'
import { linePath, scaleOf } from './plot'

describe('scaleOf', () => {
  it.each([
    ['a score on its own scale, not on its best hour', 'score', [1, 2], 2.5, 0.5],
    ['drizzle low, not as high as a downpour', 'rain', [0.2, null], 0.2, 0.1],
    ['a downpour within the plot', 'rain', [0, 8], 8, 1],
    ['a storm within the plot', 'wind', [10, 60], 60, 1],
    ['a temperature that hardly moves near the middle', 'temperature', [-3, -1], -1, 0.6],
    ['the lowest of a wide range at the bottom', 'temperature', [-10, 10], -10, 0],
  ] as const)('puts %s', (_, key, values, value, share) => {
    expect(scaleOf(key, [...values])(value)).toBeCloseTo(share)
  })
})

describe('linePath', () => {
  const half = () => 0.5

  it('breaks where an hour has no value, and still draws one that stands alone', () => {
    expect(linePath([1, 1, null, 1], half)).toBe('M0.5 0.5h0L1.5 0.5M3.5 0.5h0')
  })
})
