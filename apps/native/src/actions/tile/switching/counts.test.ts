import { describe, expect, it } from 'vitest'
import { counts } from './counts'

describe('counts', () => {
  it('shows what a press would give on the hidden face', () => {
    expect(counts(false, 11)).toEqual({ off: 11, on: 12 })
    expect(counts(true, 12)).toEqual({ off: 11, on: 12 })
  })

  it('shows no number on either face where it is not known', () => {
    expect(counts(false, undefined)).toEqual({})
    expect(counts(true, undefined)).toEqual({})
  })
})
