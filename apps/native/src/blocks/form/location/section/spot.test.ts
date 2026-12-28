import { expect, it } from 'vitest'
import { spotOf } from './spot'

const NOW = Date.UTC(2026, 11, 28)
const MINUTE = 60_000
const taken = (ago: number, horizontalAccuracy: null | number = 5) => ({
  coordinates: { latitude: 50.5, longitude: 8.25 },
  horizontalAccuracy,
  timestamp: NOW - ago,
})

it('takes an exact position as it is', () => {
  expect(spotOf(taken(5_000), false, NOW)).toEqual({ estimated: false, lat: 50.5, long: 8.25 })
})

it('takes an approximate one as a rough guess, also some minutes later', () => {
  expect(spotOf(taken(9 * MINUTE), true, NOW)).toEqual({ estimated: true, lat: 50.5, long: 8.25 })
})

it('takes one that may be off by more than 50 metres as a rough guess', () => {
  expect(spotOf(taken(5_000, 50), false, NOW)?.estimated).toBe(false)
  expect(spotOf(taken(5_000, 50.1), false, NOW)?.estimated).toBe(true)
  expect(spotOf(taken(5_000, null), false, NOW)?.estimated).toBe(false)
})

it('refuses one that arrived just now but was taken long ago', () => {
  expect(spotOf(taken(2 * MINUTE), false, NOW)).toBeUndefined()
  expect(spotOf(taken(11 * MINUTE), true, NOW)).toBeUndefined()
})

it('has no spot without a position', () => {
  expect(spotOf(null, false, NOW)).toBeUndefined()
})
