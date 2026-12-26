import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { bubbleOpens, swallowsOutsideTap } from './outsideTap'

const tap = swallowsOutsideTap.onStartShouldSetResponderCapture

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test('a tap beside an open bubble closes it and does nothing else', () => {
  const close = vi.fn()
  const closed = bubbleOpens(close)
  expect(tap()).toBe(true)
  expect(close).toHaveBeenCalledOnce()
  closed()
})

test('the second of two quick taps does nothing while the bubble fades, and a later one works', () => {
  const close = vi.fn()
  bubbleOpens(close)()
  vi.advanceTimersByTime(300)
  expect(tap()).toBe(true)
  vi.advanceTimersByTime(200)
  expect(tap()).toBe(false)
  expect(close).not.toHaveBeenCalled()
})

test('a bubble that closes late leaves the next one open', () => {
  const next = vi.fn()
  const closed = bubbleOpens(vi.fn())
  const nextClosed = bubbleOpens(next)
  closed()
  expect(tap()).toBe(true)
  expect(next).toHaveBeenCalledOnce()
  nextClosed()
})
