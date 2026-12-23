import { describe, expect, it } from 'vitest'
import { barRoom, barShape, initials } from './tabs'

describe('barShape', () => {
  it.each([
    [839, 480, 'pill'],
    [840, 480, 'rail'],
    [840, 479, 'pill'],
    [1200, 800, 'rail'],
    [360, 800, 'pill'],
  ] as const)('%i x %i dp is the %s', (width, height, shape) => {
    expect(barShape({ height, pathname: '/feed', width })).toBe(shape)
  })

  it('hides the pill while a place sheet is open', () => {
    expect(barShape({ height: 800, pathname: '/explore/place', width: 360 })).toBe('hidden')
    expect(barShape({ height: 800, pathname: '/explore/place/12', width: 360 })).toBe('hidden')
  })

  it.each([
    [599, 480, 'hidden'],
    [600, 480, 'pill'],
    [599, 479, 'pill'],
    [851, 393, 'pill'],
  ] as const)('a place on %i x %i dp leaves the bar %s', (width, height, shape) => {
    expect(barShape({ height, pathname: '/explore/place', width })).toBe(shape)
  })

  it('keeps the rail while a place is open, and the pill on other explore pages', () => {
    expect(barShape({ height: 800, pathname: '/explore/place', width: 1200 })).toBe('rail')
    expect(barShape({ height: 800, pathname: '/explore/places', width: 360 })).toBe('pill')
    expect(barShape({ height: 800, pathname: '/explore', width: 360 })).toBe('pill')
  })
})

it('keeps room at the bottom for the pill and its gaps, and for the system alone without one', () => {
  expect([barRoom('pill', 24), barRoom('rail', 24), barRoom('hidden', 24)]).toEqual([112, 24, 24])
})

describe('initials', () => {
  it.each([
    ['ada lovelace', 'AL'],
    ['ada', 'A'],
    ['  ada   augusta lovelace ', 'AA'],
    ['', ''],
    ['   ', ''],
  ])('%j gives %j', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })
})
