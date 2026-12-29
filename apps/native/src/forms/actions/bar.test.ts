import { expect, it, vi } from 'vitest'
import { isTitleBelow } from './bar'

vi.mock('react-native', () => ({}))

it.each([
  { below: false, clears: false, fontScale: 1, width: 360 },
  { below: false, clears: true, fontScale: 1, width: 360 },
  { below: false, clears: false, fontScale: 1.3, width: 411 },
  { below: true, clears: true, fontScale: 1.3, width: 411 },
  { below: true, clears: false, fontScale: 2, width: 411 },
  { below: false, clears: true, fontScale: 2, width: 840 },
])('$width wide at $fontScale, with a word to clear: $clears', ({ below, clears, ...window }) => {
  expect(isTitleBelow(window, clears)).toBe(below)
})
