import { expect, test } from 'vitest'
import { rowShown } from './rowShown'

const PLACE = { filtered: false, focused: false, placeOpen: true, search: '', withTabs: false }

test('the row is there while no place is open', () => {
  expect(rowShown({ ...PLACE, placeOpen: false })).toBe(true)
})

test('an open place alone takes it away', () => {
  expect(rowShown(PLACE)).toBe(false)
})

test('beside an open place it stays for what narrows the map', () => {
  expect(rowShown({ ...PLACE, search: 'Egg' })).toBe(true)
  expect(rowShown({ ...PLACE, filtered: true })).toBe(true)
})

test('blanks narrow nothing', () => {
  expect(rowShown({ ...PLACE, search: '  ' })).toBe(false)
})

test('it never leaves from under the keyboard', () => {
  expect(rowShown({ ...PLACE, focused: true })).toBe(true)
})

test('in one row with the tabs it stays, or they move down without it', () => {
  expect(rowShown({ ...PLACE, withTabs: true })).toBe(true)
})
