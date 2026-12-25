import { describe, expect, it } from 'vitest'
import { light } from '../../../logo/light'
import { front, land, NAME_RISES, OVERSHOOT, rise, SETTLED, start, sunk, TAGLINE_RISES, wake, WAVE } from './timeline'

const REACH = 1.23

function steps(from: number, to: number, by: number) {
  return Array.from({ length: Math.round((to - from) / by) + 1 }, (_, index) => from + index * by)
}

describe('where the clock starts', () => {
  it('is 0 where the page opens the app and shows no notice', () => {
    expect(start(true, false)).toBe(0)
  })

  it('is settled in the three other cases', () => {
    expect(SETTLED).toBe(12)
    expect([start(true, true), start(false, false), start(false, true)]).toEqual([12, 12, 12])
  })
})

describe('the landing', () => {
  it('is 0 at the start and before it', () => {
    expect([land(0), land(-1)]).toEqual([0, 0])
  })

  it('first reaches its place at 0.326 s, when the wave leaves', () => {
    expect(WAVE).toBeCloseTo(0.326, 3)
    expect(land(WAVE)).toBeCloseTo(1, 9)
    for (const time of steps(0.01, 0.32, 0.01)) expect(land(time)).toBeLessThan(1)
  })

  it('passes its place by 9.5 % at 0.46 s, and by no more at any time', () => {
    expect(OVERSHOOT).toBeCloseTo(0.095, 3)
    expect(land(0.46)).toBeCloseTo(1.095, 3)
    for (const time of steps(0, 3, 0.002)) expect(land(time)).toBeLessThanOrEqual(1 + OVERSHOOT + 1e-9)
  })

  it('stays within a hundredth of its place from 0.74 s', () => {
    for (const time of steps(0.74, 3, 0.002)) expect(Math.abs(land(time) - 1)).toBeLessThan(0.01)
    expect(Math.abs(land(0.7) - 1)).toBeGreaterThan(0.01)
  })
})

describe('the wave', () => {
  it('has no front until the logo arrives', () => {
    expect([front(-1, REACH), front(0, REACH), front(WAVE, REACH)]).toEqual([0, 0, 0])
  })

  it('runs outward, slows and never falls back', () => {
    const fronts = steps(0, 3, 0.01).map((time) => front(time, REACH))
    for (let index = 1; index < fronts.length; index++) expect(fronts[index]).toBeGreaterThanOrEqual(fronts[index - 1])
    expect(front(WAVE + 0.6, REACH)).toBeCloseTo(0.83, 2)
  })

  it('has reached its end 1.2 s later and stays there', () => {
    expect(front(WAVE + 1.19, REACH)).toBeLessThan(REACH)
    expect(front(WAVE + 1.2, REACH)).toBeCloseTo(REACH, 9)
    expect([front(WAVE + 1.21, REACH), front(SETTLED, REACH)]).toEqual([REACH, REACH])
  })

  it('is strongest as it leaves and has no strength before or after', () => {
    expect([wake(0), wake(WAVE), wake(WAVE + 1.21), wake(SETTLED)]).toEqual([0, 0, 0, 0])
    expect(wake(WAVE + 1.2)).toBeCloseTo(0, 9)
    expect(wake(WAVE + 0.001)).toBeGreaterThan(0.99)
    expect(wake(WAVE + 0.6)).toBeCloseTo(0.75, 9)
  })
})

describe('the rings', () => {
  it('never grow inward', () => {
    const sinks = steps(0, 6, 0.01).map(sunk)
    for (let index = 1; index < sinks.length; index++) expect(sinks[index]).toBeGreaterThan(sinks[index - 1])
  })

  it('are pushed 0.6 further by the wave', () => {
    expect(sunk(0.2)).toBeCloseTo(0.032, 9)
    expect(sunk(SETTLED)).toBeCloseTo(0.16 * 12 + 0.6, 6)
  })

  it('grow at the calm pace from 3 s', () => {
    for (const time of steps(3, 8, 0.5)) {
      const pace = (sunk(time + 0.1) - sunk(time)) / 0.1
      expect(pace).toBeGreaterThan(0.16 - 1e-9)
      expect(pace).toBeLessThan(0.16 * 1.03)
    }
    expect((sunk(1.1) - sunk(1)) / 0.1).toBeGreaterThan(0.16 * 1.5)
  })
})

describe('the texts', () => {
  it('rise in 0.4 s, eased out, and never pass their place', () => {
    expect([rise(0, 0.8), rise(0.8, 0.8), rise(1.2, 0.8), rise(5, 0.8)]).toEqual([0, 0, 1, 1])
    expect(rise(1, 0.8)).toBeCloseTo(0.875, 9)
    for (const time of steps(0, 2, 0.01)) {
      expect(rise(time, 0.8)).toBeGreaterThanOrEqual(0)
      expect(rise(time, 0.8)).toBeLessThanOrEqual(1)
    }
  })

  it('start at 0.8 s and at 0.95 s', () => {
    expect([NAME_RISES, TAGLINE_RISES]).toEqual([0.8, 0.95])
  })
})

it('is at rest when settled', () => {
  expect(Math.abs(land(SETTLED) - 1)).toBeLessThan(1e-9)
  expect(front(SETTLED, REACH)).toBe(REACH)
  expect(wake(SETTLED)).toBe(0)
  expect([rise(SETTLED, NAME_RISES), rise(SETTLED, TAGLINE_RISES)]).toEqual([1, 1])
  expect([0, 1, 2, 3, 4].map((face) => light(SETTLED, face))).toEqual([1, 1, 1, 1, 1])
})
