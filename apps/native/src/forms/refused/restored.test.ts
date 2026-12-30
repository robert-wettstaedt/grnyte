import type { Conflict } from '@grnyte/shared/queue/queue'
import { expect, it } from 'vitest'
import { arrived, asked } from '../conflict/choices'
import { restored } from './restored'

const conflict: Conflict = { at: null, by: 2, field: 'grade' }
const writes = [{ grade: 12, was: { grade: 11 } }]

it('lays the refused value on the server’s copy, which is what a save replaces, and knows both versions', () => {
  const row = { pending: null, values: { grade: 10, notes: 'Synced' } }
  expect(restored(row, writes, [conflict])).toEqual({
    choices: [{ ...conflict, again: false, mine: 12, offline: true, picks: 0, theirs: 10, was: 10 }],
    seed: row.values,
    values: { grade: 12, notes: 'Synced' },
  })
})

it('shows both versions of a field that changed since, although the refusal does not name it', () => {
  const later = (values: { grade?: number }, pending: null | number = null) =>
    restored({ pending, values: { notes: 'Synced', ...values } }, writes).choices
  const unnamed = { again: false, at: null, by: null, field: 'grade', offline: true, picks: 0 }
  expect(later({ grade: 10 })).toEqual([{ ...unnamed, mine: 12, theirs: 10, was: 10 }])
  expect(later({ grade: 10 }, 1)).toHaveLength(1)
  // As before the edit, as the edit has it, and not known yet.
  expect([later({ grade: 11 }), later({ grade: 12 }, 1), later({ grade: undefined })]).toEqual([[], [], []])
})

it('replaces what the refused write did while the row still shows its value, and learns their version later', () => {
  const { choices, seed, values } = restored({ pending: 1, values: { grade: 12, notes: '' } }, writes, [conflict])
  expect([seed.grade, values.grade]).toEqual([11, 12])
  expect(choices[0]).toMatchObject({ mine: 12, was: 11 })
  expect(choices[0]).not.toHaveProperty('theirs')
  expect(arrived(choices, { grade: 10 })[0].theirs).toBe(10)
})

it('takes the own value for no other version when two edits ended where they began', () => {
  const there = { grade: 11, was: { grade: 12 } }
  const { choices, seed } = restored({ pending: 1, values: { grade: 11, notes: '' } }, [...writes, there], [conflict])
  expect(choices[0]).not.toHaveProperty('theirs')
  expect(asked(choices)).toEqual({ grade: seed.grade })
})

it('keeps their version where it had come before a newer edit of the row was queued', () => {
  const { choices, seed } = restored({ pending: 1, values: { grade: 10, notes: 'Newer' } }, writes, [conflict])
  expect(seed.grade).toBe(10)
  expect(choices[0]).toMatchObject({ theirs: 10, was: 10 })
})

const lists = { tags: String }
const tagged = [{ tags: ['high', 'own'], was: { tags: ['high', 'SD'] } }]

it('lays only the own additions and removals on a list', () => {
  const row = { pending: null, values: { tags: ['high', 'SD', 'theirs'] } }
  expect(restored(row, tagged, [], lists)).toMatchObject({
    seed: { tags: ['high', 'SD', 'theirs'] },
    values: { tags: ['high', 'theirs', 'own'] },
  })
})

it('takes the own changes of a list out of what the save replaces while the row still holds them', () => {
  const row = { pending: 1, values: { tags: ['high', 'theirs', 'own'] } }
  expect(restored(row, tagged, [], lists)).toMatchObject({
    seed: { tags: ['high', 'theirs', 'SD'] },
    values: { tags: ['high', 'theirs', 'own'] },
  })
})

const [OLD, OWN, THEIRS] = [1, 2, 3].map((lat) => ({ estimated: false, lat, long: 8 }))
const moved = [{ pin: OWN, was: { pin: OLD } }]
const pinned = { ...conflict, field: 'pin' }

it('replaces what the refused edit did where the present value is not on the device', () => {
  const { choices, seed, values } = restored({ pending: null, values: { pin: undefined } }, moved, [pinned])
  expect([seed.pin, values.pin]).toEqual([OLD, OWN])
  expect(choices[0]).toMatchObject({ mine: OWN, was: OLD })
  expect(choices[0]).not.toHaveProperty('theirs')
})

it('keeps a location that was set since', () => {
  const { choices, seed, values } = restored({ pending: 1, values: { pin: THEIRS } }, moved, [pinned])
  expect([seed.pin, values.pin]).toEqual([THEIRS, OWN])
  expect(choices[0]).toMatchObject({ theirs: THEIRS })
})
