// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { noteFailure, REPEAT_WINDOW_MS } from './repeats.server'

describe('noteFailure', () => {
  it('logs the first of a kind, counts its repeats in the window, and reports them with the next', () => {
    const at = 1_000_000_000
    expect(noteFailure('a', at)).toEqual({ folded: 0, log: true })
    expect(noteFailure('a', at + 1)).toEqual({ folded: 0, log: false })
    expect(noteFailure('a', at + 2)).toEqual({ folded: 0, log: false })

    expect(noteFailure('a', at + REPEAT_WINDOW_MS)).toEqual({ folded: 2, log: true })
  })

  it('stays bounded in a storm of distinct failures, forgetting the oldest first', () => {
    const at = 2_000_000_000
    for (let i = 0; i < 600; i++) noteFailure(`storm-${i}`, at)

    // Still in its window, but forgotten: it logs again.
    expect(noteFailure('storm-0', at + 1).log).toBe(true)
    // The newest is still remembered.
    expect(noteFailure('storm-599', at + 1).log).toBe(false)
  })
})
