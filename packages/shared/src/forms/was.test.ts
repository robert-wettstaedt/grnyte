import { beforeWrites, restoreFields, wasOf } from '#forms/was'
import { expect, it } from 'vitest'

const seed = { description: 'Shady.', name: 'Wolfsschlucht' }

it('names only the fields that changed, with the value the form opened with', () => {
  expect(wasOf(seed, { ...seed, name: 'Bärenschlucht' }, ['description', 'name'])).toEqual({ name: 'Wolfsschlucht' })
  expect(wasOf(seed, { ...seed }, ['description', 'name'])).toEqual({})
})

it('takes nothing for an empty text, and spaces around a text for no change', () => {
  expect(wasOf({ description: null }, { description: '' }, ['description'])).toEqual({})
  expect(wasOf(seed, { description: 'Shady.\n', name: ' Wolfsschlucht' }, ['description', 'name'])).toEqual({})
  expect(wasOf(seed, { ...seed, description: '' }, ['description'])).toEqual({ description: 'Shady.' })
})

const FIELDS = ['gradeFk', 'notes', 'rating'] as const
const row = { gradeFk: 11, notes: 'Left heel', rating: 3 }
const writes = [
  { gradeFk: 12, notes: 'Toe', was: { gradeFk: 10, notes: 'Heel' } },
  { gradeFk: 13, notes: 'Unchanged by this one', was: { gradeFk: 12 } },
]

it('lays refused writes on the row, the newest value of each field they changed', () => {
  expect(restoreFields(row, writes, FIELDS)).toEqual({ gradeFk: 13, notes: 'Toe', rating: 3 })
  expect(restoreFields(row, [{ was: { gradeFk: 11 } }], FIELDS).gradeFk).toBeUndefined()
  expect(restoreFields(row, [{ gradeFk: 12, was: null }], FIELDS)).toEqual(row)
})

it('takes refused values back to what the oldest write replaced', () => {
  const shown = { gradeFk: 13, notes: 'Toe', rating: 3 }
  expect(beforeWrites(shown, writes, FIELDS)).toEqual({ gradeFk: 10, notes: 'Heel', rating: 3 })
})

it('takes nothing back where the row shows another value by now', () => {
  expect(beforeWrites({ gradeFk: 11, notes: 'Toe', rating: 3 }, writes, FIELDS)).toEqual({
    gradeFk: 11,
    notes: 'Heel',
    rating: 3,
  })
})
