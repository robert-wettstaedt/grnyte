import { haversineMetres } from '#geo/distance'
import { describe, expect, it } from 'vitest'

describe('haversineMetres', () => {
  it('is zero for the same point', () => {
    expect(haversineMetres({ lat: 52.5, long: 13.4 }, { lat: 52.5, long: 13.4 })).toBe(0)
  })

  it('measures ~111 km per degree of latitude', () => {
    expect(haversineMetres({ lat: 0, long: 0 }, { lat: 1, long: 0 })).toBeCloseTo(111_195, -2)
  })

  it('matches a known city pair (London → Paris ≈ 343 km)', () => {
    const d = haversineMetres({ lat: 51.5074, long: -0.1278 }, { lat: 48.8566, long: 2.3522 })
    expect(d / 1000).toBeCloseTo(344, -1)
  })
})
