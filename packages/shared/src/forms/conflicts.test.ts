import { expect, it } from 'vitest'
import { conflictBasis, isTheirs, joinConflicts, parseConflicts } from './conflicts'

const name = { at: null, by: 2, field: 'name' }

it('keeps the later refusal of a field, and each topo line for itself', () => {
  const later = { ...name, by: 3 }
  const line = { at: null, by: 2, field: 'lines', line: 1 }
  const otherLine = { ...line, line: 2 }
  expect(joinConflicts([name, line], [later, otherLine])).toEqual([line, later, otherLine])
})

it('names the stored value as the one a save past a conflict replaces, and only there', () => {
  const seed = { description: 'old', name: 'old' }
  const stored = { description: 'theirs too', name: 'theirs' }
  expect(conflictBasis(seed, stored, [name])).toEqual({ description: 'old', name: 'theirs' })
})

it('leaves out a topo line and a field the device does not know', () => {
  const seed = { name: 'old' }
  const conflicts = [
    { ...name, line: 4 },
    { ...name, field: 'location' },
  ]
  expect(conflictBasis(seed, { name: 'theirs' }, conflicts)).toStrictEqual(seed)
})

it('tells their value by its content, with nothing set equal to an empty text', () => {
  expect(isTheirs(null, '')).toBe(true)
  expect(isTheirs('', null)).toBe(true)
  expect(isTheirs(['a'], ['a'])).toBe(true)
  expect(isTheirs('mine', 'theirs')).toBe(false)
})

it('reads the kept conflicts, or none', () => {
  expect(parseConflicts(JSON.stringify([name]))).toEqual([name])
  expect(parseConflicts(null)).toBeUndefined()
})
