import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { waitFor } from './wait'

const TIMES = { atMost: 1000, every: 50 }

describe('waitFor', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('goes on once the answer is yes, and asks no more', async () => {
    const answers = [false, false, true, true]
    const isThere = vi.fn(() => Promise.resolve(answers.shift()!))
    const then = vi.fn()
    waitFor(isThere, then, TIMES)
    await vi.advanceTimersByTimeAsync(100)
    expect(then).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(400)
    expect([then.mock.calls.length, isThere.mock.calls.length]).toEqual([1, 3])
  })

  it('goes on after the longest wait, whatever the answer', async () => {
    const then = vi.fn()
    waitFor(() => Promise.resolve(false), then, TIMES)
    await vi.advanceTimersByTimeAsync(999)
    expect(then).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(60)
    expect(then).toHaveBeenCalledTimes(1)
  })

  it('goes on after the longest wait while a question stays open', async () => {
    const then = vi.fn()
    waitFor(() => new Promise<boolean>(() => {}), then, TIMES)
    await vi.advanceTimersByTimeAsync(999)
    expect(then).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(then).toHaveBeenCalledTimes(1)
  })

  it('goes on when the question fails', async () => {
    const then = vi.fn()
    waitFor(() => Promise.reject(new Error('no map')), then, TIMES)
    await vi.advanceTimersByTimeAsync(50)
    expect(then).toHaveBeenCalledTimes(1)
  })

  it('stays quiet once stopped, also with an answer on its way', async () => {
    const then = vi.fn()
    let answer = (_: boolean) => {}
    const stop = waitFor(() => new Promise<boolean>((resolve) => (answer = resolve)), then, TIMES)
    await vi.advanceTimersByTimeAsync(50)
    stop()
    answer(true)
    await vi.advanceTimersByTimeAsync(2000)
    expect(then).not.toHaveBeenCalled()
  })
})
