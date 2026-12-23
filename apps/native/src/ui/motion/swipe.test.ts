import { describe, expect, it } from 'vitest'
import { pulled, speedAtRelease, swipedAway } from './swipe'

describe('a swiped toast of 60 dp', () => {
  it.each([
    ['a short drag let go at rest', 20, 0, false],
    ['a drag past half of it', 31, 0, true],
    ['a short flick down', 12, 0.1, true],
    ['a long drag flicked back up', 45, -0.1, false],
    ['a flick up', -10, -2, false],
  ])('%s', (_what, distance, speed, away) => {
    expect(swipedAway(distance, speed, 60)).toBe(away)
  })

  it('has no speed left once the finger rested, though the last move was quick', () => {
    expect(speedAtRelease(0.06, 1000)).toBe(0)
    expect(speedAtRelease(0.06, 16)).toBe(0.06)
  })

  it('follows the finger down, and less and less up', () => {
    expect(pulled(25, 60)).toBe(25)
    expect(pulled(-20, 60)).toBeCloseTo(-9.3, 1)
    expect(pulled(-1000, 60)).toBeGreaterThan(-60)
  })
})
