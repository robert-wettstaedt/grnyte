import { describe, expect, it } from 'vitest'
import { light, lit } from './light'

const FACES = [0, 1, 2, 3, 4]

describe('the light on a face', () => {
  it('leaves every face at its own colour until 0.44 s', () => {
    for (const time of [-1, 0, 0.2, 0.44]) expect(FACES.map((face) => light(time, face))).toEqual([1, 1, 1, 1, 1])
  })

  it('peaks at 2.2 on each face in its turn, 0.09 s apart', () => {
    const peaks = [0.56, 0.65, 0.74, 0.83, 0.92]
    for (const face of FACES) expect(light(peaks[face], face)).toBeCloseTo(2.2, 9)
  })

  it('has reached the second face and no later one while the first peaks', () => {
    const [first, second, ...later] = FACES.map((face) => light(0.56, face))
    expect(first).toBeCloseTo(2.2, 9)
    expect(second).toBeGreaterThan(1)
    expect(second).toBeLessThan(2.2)
    expect(later).toEqual([1, 1, 1])
  })

  it('rises and falls eased out: seven eighths of the way at half the time', () => {
    expect(light(0.5, 0)).toBeCloseTo(2.05, 9)
    expect(light(0.91, 0)).toBeCloseTo(1.15, 9)
  })

  it('never leaves the span from 1 to 2.2', () => {
    for (let time = 0; time <= 2; time += 0.005) {
      for (const face of FACES) {
        expect(light(time, face)).toBeGreaterThanOrEqual(1)
        expect(light(time, face)).toBeLessThanOrEqual(2.2 + 1e-9)
      }
    }
  })

  it('is back at 1 on the last face at 1.62 s, and on all by 1.7 s', () => {
    expect(light(1.61, 4)).toBeGreaterThan(1)
    expect(light(1.62, 4)).toBe(1)
    expect(FACES.map((face) => light(1.7, face))).toEqual([1, 1, 1, 1, 1])
  })
})

describe('a fill under a light', () => {
  it('is itself at 1', () => {
    expect(lit([0.5, 0.25, 0.75, 1], 1)).toEqual([0.5, 0.25, 0.75, 1])
  })

  it('brightens each channel, stops at white and stays opaque', () => {
    const [red, green, blue, alpha] = lit([0.5, 0.25, 0.75, 1], 2.2)
    expect(red).toBe(1)
    expect(green).toBeCloseTo(0.55, 9)
    expect(blue).toBe(1)
    expect(alpha).toBe(1)
  })
})
