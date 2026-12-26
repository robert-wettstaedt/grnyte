import { describe, expect, it } from 'vitest'
import { follow, pulledTo, returned } from './pull'

const times = Array.from({ length: 2001 }, (_, index) => index / 1000)

describe('how far the rock follows', () => {
  it('stands still under a finger that has not moved', () => {
    expect(follow({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 })
  })

  it('shows 62 dp of 100 and 106 dp of 200, to every side', () => {
    expect(follow({ x: 100, y: 0 }).x).toBeCloseTo(62.07, 2)
    expect(follow({ x: 0, y: -200 }).y).toBeCloseTo(-105.88, 2)
  })

  it('keeps the direction and goes on with the finger, however far', () => {
    let last = 0
    for (let finger = 5; finger < 3000; finger += 5) {
      const { x, y } = follow({ x: 0.6 * finger, y: -0.8 * finger })
      expect(y / x).toBeCloseTo(-4 / 3, 9)
      expect(Math.hypot(x, y)).toBeGreaterThan(last)
      last = Math.hypot(x, y)
    }
    expect(last).toBeLessThan(360)
  })

  it('goes on from where the rock is when a finger catches it', () => {
    const finger = pulledTo({ x: 62.07, y: 0 })
    expect(finger.x).toBeCloseTo(100, 1)
    const slanted = follow(pulledTo({ x: -30, y: 40 }))
    expect(slanted.x).toBeCloseTo(-30, 9)
    expect(slanted.y).toBeCloseTo(40, 9)
  })

  it('stays on its side where a throw has carried it further than a finger could', () => {
    for (const x of [340, 360, 500]) {
      expect(pulledTo({ x, y: 0 }).x).toBeCloseTo(8160, 6)
      expect(pulledTo({ x: -x, y: 0 }).x).toBeCloseTo(-8160, 6)
    }
  })
})

describe('the return', () => {
  it('begins where the rock was let go, with the speed it had, inward and outward', () => {
    for (const speed of [-900, 0, 900]) {
      expect(returned(62, speed, 0, false)).toBe(62)
      expect((returned(62, speed, 1e-6, false) - 62) / 1e-6).toBeCloseTo(speed, 0)
    }
  })

  it('goes on outward first when it was thrown outward', () => {
    expect(Math.max(...times.map((time) => returned(62, 1000, time, false)))).toBeCloseTo(102, 0)
  })

  it('passes its place once by a tenth, and rests', () => {
    const places = times.map((time) => returned(62, 0, time, false))
    expect(Math.min(...places)).toBeCloseTo(-5.9, 1)
    expect(Math.max(...places.slice(740).map(Math.abs))).toBeLessThan(0.6)
    expect(returned(62, 0, 2, false)).toBe(0)
  })

  it('never passes its place with reduced motion, and leaves the speed out', () => {
    for (const time of times.slice(0, 2000)) expect(returned(62, -3000, time, true)).toBeGreaterThan(0)
    expect(returned(62, -3000, 2, true)).toBe(0)
    expect(returned(62, 0, 0.2, true)).toBeCloseTo(30.58, 2)
  })
})
