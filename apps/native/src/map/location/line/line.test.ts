import { describe, expect, it } from 'vitest'
import { lineOf } from './line'

const precise = { approximate: false, asked: true, granted: true }
/** A block in a forest, and points north of it: a degree of latitude is 111,195 m. */
const spot = { lat: 49, long: 11 }
const north = (metres: number) => ({ at: [11, 49 + metres / 111_195] as [number, number], old: false })

describe('lineOf', () => {
  it('offers to show the distance to a reader who was never asked', () => {
    expect(lineOf({ approximate: false, asked: false, granted: false }, undefined, spot)).toEqual({ kind: 'ask' })
  })

  it('shows nothing before the system has said what the reader allowed', () => {
    expect(lineOf(undefined, undefined, spot)).toEqual({ kind: 'none' })
  })

  it('shows nothing once the reader refused', () => {
    expect(lineOf({ approximate: false, asked: true, granted: false }, undefined, spot)).toEqual({ kind: 'none' })
  })

  it('shows nothing for an approximate location, though a position is known', () => {
    expect(lineOf({ ...precise, approximate: true }, north(400), spot)).toEqual({ kind: 'none' })
  })

  it('shows how far the place is from an exact position', () => {
    const line = lineOf(precise, north(400), spot)
    expect(line.kind).toBe('away')
    expect(line.kind === 'away' && line.metres).toBeCloseTo(400, 0)
  })

  it('says that the reader is there within 50 metres', () => {
    expect(lineOf(precise, north(49), spot)).toEqual({ kind: 'here' })
    expect(lineOf(precise, north(51), spot).kind).toBe('away')
  })

  it('offers the distance again while no position is known', () => {
    expect(lineOf(precise, undefined, spot)).toEqual({ kind: 'ask' })
  })

  it('offers the distance again for an old position', () => {
    expect(lineOf(precise, { ...north(400), old: true }, spot)).toEqual({ kind: 'ask' })
  })
})
