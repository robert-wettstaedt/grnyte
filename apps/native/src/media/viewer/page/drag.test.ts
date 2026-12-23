import { describe, expect, it } from 'vitest'
import { leaves, resisted } from './drag'

describe('leaves', () => {
  it('goes when dragged far, down or up', () => {
    expect(leaves(130, 0)).toBe(true)
    expect(leaves(-130, 0)).toBe(true)
    expect(leaves(80, 0)).toBe(false)
  })
  it('goes when a short drag is thrown on', () => {
    expect(leaves(40, 1000)).toBe(true)
    expect(leaves(-40, -1000)).toBe(true)
  })
  it('stays when it is thrown back', () => {
    expect(leaves(40, -2000)).toBe(false)
    expect(leaves(150, -1000)).toBe(false)
  })
})

describe('resisted', () => {
  it('follows the finger up to the edge', () => {
    expect(resisted(10, 20, 100)).toBe(30)
  })
  it('gives way less past it, on both sides', () => {
    expect(resisted(100, 10, 100)).toBeCloseTo(104)
    expect(resisted(-100, -10, 100)).toBeCloseTo(-104)
    expect(resisted(0, 10, 0)).toBeCloseTo(4)
  })
  it('slows only the part past the edge', () => {
    expect(resisted(95, 15, 100)).toBeCloseTo(104)
  })
  it('follows the finger on the way back', () => {
    expect(resisted(120, -10, 100)).toBe(110)
  })
})
