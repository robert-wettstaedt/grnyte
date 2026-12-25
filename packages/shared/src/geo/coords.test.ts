import { parseCoords, stringifyCoords } from '#geo/coords'
import { describe, expect, it } from 'vitest'

describe('stringifyCoords', () => {
  it('keeps six decimals', () => {
    expect(stringifyCoords({ lat: 47.1234564, long: 8.5 })).toBe('47.123456,8.500000')
  })

  it('marks an estimated pin', () => {
    expect(stringifyCoords({ lat: -47, long: -8.5 }, true)).toBe('~-47.000000,-8.500000')
  })
})

describe('parseCoords', () => {
  it('reads both kinds of pin', () => {
    expect(parseCoords('47.123456,8.500000')).toEqual({ estimated: false, lat: 47.123456, long: 8.5 })
    expect(parseCoords('~-47.000000,-8.500000')).toEqual({ estimated: true, lat: -47, long: -8.5 })
  })

  it.each([undefined, null, '', 'Westwand', '47.1', '47.1,east', '{"action":"lines"}'])(
    'reads no pin in %j',
    (value) => {
      expect(parseCoords(value)).toBeNull()
    },
  )
})
