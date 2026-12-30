import { beforeWrites, restoreFields, restoreList, undone, wasOf } from '#forms/was'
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

it('takes a value that is not known on the device from the oldest write', () => {
  const unknown = { gradeFk: undefined, notes: undefined, rating: undefined }
  expect(beforeWrites(unknown, writes, FIELDS)).toEqual({ gradeFk: 10, notes: 'Heel', rating: undefined })
})

it('tells one location from another', () => {
  const [first, refused, synced] = [1, 2, 3].map((lat) => ({ estimated: false, lat, long: 8 }))
  const moved = [{ pin: refused, was: { pin: first } }]
  expect(beforeWrites({ pin: synced }, moved, ['pin'])).toEqual({ pin: synced })
  expect(beforeWrites({ pin: { ...refused } }, moved, ['pin'])).toEqual({ pin: first })
  expect(beforeWrites({ pin: null }, [{ pin: null, was: { pin: first } }], ['pin'])).toEqual({ pin: first })
})

const tagged = [
  { tags: ['high', 'crimpy'], was: { tags: ['high', 'SD'] } },
  { name: 'Karma', was: { name: 'Karm' } },
]

it('applies only the own additions and removals to a list', () => {
  expect(restoreList(['high', 'SD', 'theirs'], tagged, 'tags')).toEqual(['high', 'theirs', 'crimpy'])
  expect(restoreList(['high', 'crimpy'], tagged, 'tags')).toEqual(['high', 'crimpy'])
})

it('follows an entry that one write added and a later one took off', () => {
  const back = { tags: ['high', 'SD'], was: { tags: ['high', 'crimpy'] } }
  expect(restoreList(['high', 'SD'], [...tagged, back], 'tags')).toEqual(['high', 'SD'])
})

it('names the entries of a list by the function it gets', () => {
  const added = [{ people: [{ name: 'ada' }, { name: 'Bea' }], was: { people: [{ name: 'Ada' }] } }]
  const key = ({ name }: { name: string }) => name.toLowerCase()
  expect(restoreList([{ name: 'Ada' }], added, 'people', key)).toEqual([{ name: 'Ada' }, { name: 'Bea' }])
})

it('takes the own changes of a list back, and keeps what else it holds', () => {
  expect(restoreList(['high', 'theirs', 'crimpy'], undone(tagged), 'tags')).toEqual(['high', 'theirs', 'SD'])
})
