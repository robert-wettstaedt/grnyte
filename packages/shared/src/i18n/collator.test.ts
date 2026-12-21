import { sortByName } from '#i18n/collator'
import { expect, it } from 'vitest'

const id = (row: { id: number }) => row.id

it('orders raw names as a reader does, not by their bytes, a nameless row first', () => {
  const rows = ['Zecke', 'ärger', 'ameise', 'Block 10', 'Block 9', ''].map((name, index) => ({ id: index, name }))

  expect(sortByName(rows, 'de', id).map((row) => row.name)).toEqual([
    '',
    'ameise',
    'ärger',
    'Block 9',
    'Block 10',
    'Zecke',
  ])
})

it('orders in the given language: Swedish puts ä after z', () => {
  const rows = ['ärger', 'Zecke'].map((name, index) => ({ id: index, name }))

  expect(sortByName(rows, 'sv', id).map((row) => row.name)).toEqual(['Zecke', 'ärger'])
})

it('keeps ties in id order when the names run backwards', () => {
  const rows = [
    { id: 2, name: 'Dach' },
    { id: 1, name: 'Dach' },
    { id: 3, name: 'Ameise' },
  ]

  expect(sortByName(rows, 'de', id, 'desc').map(id)).toEqual([1, 2, 3])
})

it('breaks a tie by id, so rows syncing in do not swap places', () => {
  const rows = [
    { id: 2, name: 'Dach' },
    { id: 1, name: 'Dach' },
  ]

  expect(sortByName(rows, 'de', id).map(id)).toEqual([1, 2])
})
