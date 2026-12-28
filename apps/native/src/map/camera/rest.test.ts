import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createRest, REST_MS } from './rest'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('tells once that a map stands still whose move was never reported as ended', () => {
  const onRest = vi.fn()
  const rest = createRest(onRest)
  rest.moved()
  vi.advanceTimersByTime(REST_MS - 1)
  rest.moved()
  vi.advanceTimersByTime(REST_MS - 1)
  expect(onRest).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(onRest).toHaveBeenCalledTimes(1)
})

it('is on the move until it has told, and again with the next report', () => {
  const rest = createRest(() => undefined)
  rest.moved()
  expect(rest.isMoving()).toBe(true)
  vi.advanceTimersByTime(REST_MS)
  expect(rest.isMoving()).toBe(false)
  rest.moved()
  expect(rest.isMoving()).toBe(true)
  rest.ended()
  expect(rest.isMoving()).toBe(false)
})

it('says nothing after an end that was reported', () => {
  const onRest = vi.fn()
  const rest = createRest(onRest)
  rest.moved()
  rest.ended()
  vi.advanceTimersByTime(2 * REST_MS)
  expect(onRest).not.toHaveBeenCalled()
})
