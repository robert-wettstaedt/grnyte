import { expect, test } from 'vitest'
import { shownState } from './shownState'

const NOT = { known: false, opened: false, sector: false }

test('an opened form keeps its fields whatever is read later', () => {
  expect(shownState('denied', { ...NOT, opened: true })).toBe('ready')
})

test('a sector is named as the reason, any other refusal is the permission', () => {
  expect(shownState('denied', { ...NOT, sector: true })).toBe('sector')
  expect(shownState('denied', NOT)).toBe('denied')
})

test('a readable form without a place waits for the regions, then says there is none', () => {
  expect(shownState('ready', NOT)).toBe('waiting')
  expect(shownState('ready', { ...NOT, known: true })).toBe('noRegion')
  expect(shownState('missing', { ...NOT, known: true })).toBe('missing')
})
