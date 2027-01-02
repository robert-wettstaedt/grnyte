import { expect, it } from 'vitest'
import { bothOf, saidOf } from './both'

const MINE = { estimated: false, lat: 47.9959, long: 7.8522 }
const NAMES = { mine: 'Mine', theirs: 'Anna' }
// 0.001 degrees of latitude are 111 metres.
const THEIRS = { ...MINE, lat: 47.9969 }

it('says both names, which one is chosen and how far apart they are', () => {
  const both = { mine: MINE, names: NAMES, side: 'mine', theirs: THEIRS } as const
  expect(saidOf(both, false)).toMatch(/^Locations: Mine \(chosen\) and Anna, 11\d m apart$/)
  expect(saidOf({ ...both, side: 'theirs' }, false)).toMatch(/^Locations: Anna \(chosen\) and Mine, /)
  expect(saidOf(both, true)).toContain('36')
})

it('keeps mine and theirs apart, whichever the form holds', () => {
  const both = { mine: MINE, names: NAMES, theirs: THEIRS }
  expect(bothOf(MINE, THEIRS, { author: 'Anna', side: 'mine', you: false })).toEqual({ ...both, side: 'mine' })
  expect(bothOf(THEIRS, MINE, { author: 'Anna', side: 'theirs', you: false })).toEqual({ ...both, side: 'theirs' })
})
