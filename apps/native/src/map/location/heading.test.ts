import { describe, expect, it } from 'vitest'
import { eased, hasTurned } from './heading'

describe('hasTurned', () => {
  it('draws the first heading', () => {
    expect(hasTurned(undefined, 10)).toBe(true)
  })

  it('waits for one degree', () => {
    expect(hasTurned(10, 10.5)).toBe(false)
    expect(hasTurned(10, 11)).toBe(true)
    expect(hasTurned(10, 9)).toBe(true)
  })

  it('counts the short way past north', () => {
    expect(hasTurned(359.5, 0)).toBe(false)
    expect(hasTurned(359, 0)).toBe(true)
  })
})

describe('eased', () => {
  it('starts at the first heading', () => {
    expect(eased(undefined, 80)).toBe(80)
  })

  it('goes part of the way', () => {
    expect(eased(10, 20)).toBeCloseTo(13)
    expect(eased(20, 10)).toBeCloseTo(17)
  })

  it('goes the short way past north, and stays within 0 to 360', () => {
    expect(eased(350, 10)).toBeCloseTo(356)
    expect(eased(358, 18)).toBeCloseTo(4)
    expect(eased(5, 345)).toBeCloseTo(359)
  })
})
