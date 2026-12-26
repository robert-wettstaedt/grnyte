import { expect, test } from 'vitest'
import { light } from '../../logo/light'
import { lightTime, opened, OVER } from './opening'

const FACES = [0, 1, 2, 3, 4]
const lightAt = (seconds: number) => FACES.map((face) => light(lightTime(seconds), face))

test('the light crosses the five faces one after the other, within 0.4 s', () => {
  expect(lightAt(0)).toEqual([1, 1, 1, 1, 1])
  const frames = Array.from({ length: 401 }, (_, ms) => lightAt(ms / 1000))
  const brightest = FACES.map((face) =>
    frames.findIndex((now) => now[face] === Math.max(...frames.map((f) => f[face]))),
  )
  expect(brightest).toEqual([...brightest].sort((a, b) => a - b))
  expect(new Set(brightest).size).toBe(5)
  expect(lightAt(0.39)[4]).toBeGreaterThan(1)
  expect(lightAt(0.4)).toEqual([1, 1, 1, 1, 1])
})

test('the logo stands still under the light, then opens within half a second', () => {
  expect(OVER).toBe(0.5)
  for (const seconds of [0, 0.2, 0.35]) expect(opened(seconds)).toEqual({ opacity: 1, scale: 1 })
  // Eased out: more than half of it is done after half of its time.
  expect(opened(0.425).opacity).toBeLessThan(0.5)
  expect(opened(0.425).scale).toBeGreaterThan(1.06)
  expect(opened(0.5).opacity).toBe(0)
  expect(opened(0.5).scale).toBeCloseTo(1.12, 9)
  expect(opened(2)).toEqual(opened(0.5))
})
