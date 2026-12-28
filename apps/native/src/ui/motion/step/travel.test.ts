import { describe, expect, it } from 'vitest'
import { heldAt, travelOf } from './travel'

describe('travelOf', () => {
  it('comes from below for the next and from above for the previous', () => {
    expect(travelOf('next', false)).toBeGreaterThan(0)
    expect(travelOf('previous', false)).toBe(-travelOf('next', false))
  })

  it('stays in place with reduced motion', () => {
    expect(travelOf('next', true)).toBe(0)
    expect(travelOf('previous', true)).toBe(0)
  })
})

describe('heldAt', () => {
  it('moves the old content up by what the page scrolls back', () => {
    // On iOS the top is below zero, under the header.
    expect(heldAt(184, -116)).toBe(-300)
  })

  it('leaves it in place on a page at its top, scrolled before or not', () => {
    expect(heldAt(-116, -116)).toBe(0)
    expect(heldAt(Number.NaN, -116)).toBe(0)
  })
})
