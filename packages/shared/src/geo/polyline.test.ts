import { decodePath, encodePath } from '#geo/polyline'
import { describe, expect, it } from 'vitest'

// The strings were recorded from OpenLayers, which wrote every path stored before this codec.
describe('encodePath', () => {
  it('writes a path as OpenLayers did', () => {
    expect(
      encodePath([
        [52.5163, 13.3777],
        [52.517, 13.379],
        [52.5181, 13.3805],
      ]),
    ).toBe('{ap_IsyspAkCcG{EkH')
  })

  // Sixteen steps are 32 once doubled for the sign, the first value that no longer fits five bits.
  it('continues into a second character at the first value that needs one', () => {
    expect(encodePath([[0.00016, 0]])).toBe('_@?')
  })

  it('writes negative coordinates as OpenLayers did', () => {
    expect(
      encodePath([
        [-33.86882, -151.20929],
        [-33.8691, -151.2101],
      ]),
    ).toBe('b_vmE`a|y[v@`D')
  })

  it('rounds through metres, where rounding the degrees directly would write another last digit', () => {
    expect(encodePath([[48.000005, 11.5]])).toBe('__~cH_beeA')
  })

  it('writes nothing for no points', () => {
    expect(encodePath([])).toBe('')
  })
})

describe('decodePath', () => {
  it('reads a path back to its points', () => {
    expect(decodePath('{ap_IsyspAkCcG{EkH')).toEqual([
      [52.5163, 13.3777],
      [52.517, 13.379],
      [52.5181, 13.3805],
    ])
  })

  it('reads negative coordinates', () => {
    expect(decodePath('b_vmE`a|y[v@`D')).toEqual([
      [-33.86882, -151.20929],
      [-33.8691, -151.2101],
    ])
  })

  it('reads an empty string as no points', () => {
    expect(decodePath('')).toEqual([])
  })

  it('ends a path cut in the middle of a point with a longitude that is not a number', () => {
    expect(decodePath('{ap_IsyspAkC')).toEqual([
      [52.5163, 13.3777],
      [52.517, NaN],
    ])
  })
})
