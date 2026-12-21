import { fromMercator, toMercator } from '#geo/mercator'
import { describe, expect, it } from 'vitest'

// Every number here was recorded from OpenLayers.
describe('toMercator', () => {
  it('projects degrees to metres, longitude first', () => {
    expect(toMercator([13.3777, 52.5163])).toEqual([1489198.751985176, 6894022.931451807])
  })

  it('keeps going above the latitude where the square map ends', () => {
    expect(toMercator([0, 86])).toEqual([0, 21396567.252405364])
  })

  it('stops at a finite value at both poles', () => {
    expect(toMercator([0, 90])).toEqual([0, 238107693.26496765])
    expect(toMercator([0, -90])).toEqual([0, -238107693.26496765])
  })
})

describe('fromMercator', () => {
  it('projects metres back to degrees, longitude first', () => {
    expect(fromMercator([1489198.8, 6894530.5])).toEqual([13.377700431324504, 52.51907457100663])
  })
})
