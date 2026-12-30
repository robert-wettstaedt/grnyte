import { expect, it } from 'vitest'
import { take } from './taken'

const seed = { grade: 5, tags: ['SD', 'high'], text: 'Old' }
const rule = { lists: { tags: String }, stays: () => false }
const opened = { counts: {}, opened: seed, seed }

it('answers nothing while the row is as the form opened with it, also in another order', () => {
  const stored = { ...seed, tags: ['high', 'SD'] }
  expect(take(opened, { ...rule, stored, values: { ...seed, grade: 6 } })).toBeUndefined()
})

it('counts only the fields whose value moves', () => {
  const stored = { grade: 8, tags: ['SD'], text: 'New' }
  const values = { ...seed, grade: 6 }
  const next = take(opened, { ...rule, stored, values })
  expect(next).toEqual({
    change: { tags: ['SD'], text: 'New' },
    taken: {
      counts: { tags: 1, text: 1 },
      opened: { grade: 5, tags: ['SD'], text: 'New' },
      seed: { grade: 5, tags: ['SD'], text: 'New' },
    },
  })
  const later = take(next!.taken, {
    ...rule,
    stored: { ...stored, text: 'Newer' },
    values: { ...values, ...next!.change },
  })
  expect(later?.taken.counts).toEqual({ tags: 1, text: 2 })
  expect(later?.change).toEqual({ text: 'Newer' })
})

it('moves only the seed of a list to which both added the same', () => {
  const values = { ...seed, tags: ['SD', 'high', 'project'] }
  const next = take(opened, { ...rule, stored: values, values })
  expect(next).toMatchObject({ change: {}, taken: { counts: {}, seed: { tags: ['SD', 'high', 'project'] } } })
})

it('moves a refused edit that the form opened with along, so that leaving finds no change', () => {
  const refused = { grade: 6, tags: ['SD', 'high', 'project'], text: 'Old' }
  const stored = { grade: 5, tags: ['SD', 'high', 'benchmark'], text: 'New' }
  const next = take({ counts: {}, opened: refused, seed }, { ...rule, stored, values: refused })
  expect({ ...refused, ...next?.change }).toEqual(next?.taken.opened)
  expect(next?.taken.opened).toEqual({ grade: 6, tags: ['SD', 'high', 'benchmark', 'project'], text: 'New' })
})
