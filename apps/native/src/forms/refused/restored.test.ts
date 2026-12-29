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
  expect(restored(row, writes).choices).toEqual([])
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
