import { describe, expect, it } from 'vitest'
import { barRoom, barShape, initials } from './tabs'
import { windowSize } from './windowSize'

describe('barShape', () => {
  it.each([
    [839, 480, 'pill'],
    [840, 480, 'rail'],
    [840, 479, 'pill'],
    [1200, 800, 'rail'],
    [360, 800, 'pill'],
  ] as const)('%i x %i dp is the %s', (width, height, shape) => {
    expect(barShape(windowSize({ height, width }))).toBe(shape)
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
