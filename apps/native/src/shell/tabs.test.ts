import { describe, expect, it } from 'vitest'
import { barRoom, barShape, initials } from './tabs'
import { windowSize } from './windowSize'

const shapeAt = (width: number, height: number, pathname: string) =>
  barShape({ ...windowSize({ height, width }), pathname })

describe('barShape', () => {
  it.each([
    [839, 480, 'pill'],
    [840, 480, 'rail'],
    [840, 479, 'pill'],
    [1200, 800, 'rail'],
    [360, 800, 'pill'],
  ] as const)('%i x %i dp is the %s', (width, height, shape) => {
    expect(shapeAt(width, height, '/feed')).toBe(shape)
  })

  it('hides the pill while a place sheet is open', () => {
    expect(shapeAt(360, 800, '/explore/place')).toBe('hidden')
    expect(shapeAt(360, 800, '/explore/place/12')).toBe('hidden')
  })

  it.each([
    [599, 480, 'hidden'],
    [600, 480, 'pill'],
    [599, 479, 'pill'],
    [851, 393, 'pill'],
  ] as const)('a place on %i x %i dp leaves the bar %s', (width, height, shape) => {
    expect(shapeAt(width, height, '/explore/place')).toBe(shape)
  })

  it('keeps the rail while a place is open, and the pill on other explore pages', () => {
    expect(shapeAt(1200, 800, '/explore/place')).toBe('rail')
    expect(shapeAt(360, 800, '/explore/places')).toBe('pill')
    expect(shapeAt(360, 800, '/explore')).toBe('pill')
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
