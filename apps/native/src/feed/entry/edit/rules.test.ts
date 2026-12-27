import { expect, test } from 'vitest'
import type { FeedEntity } from '../../rows/entity'
import { cardOf } from '../stories.fixture'
import { isQuiet } from './rules'

const edit = cardOf<FeedEntity>({ entity: { name: 'Riss' }, objectType: 'route' })
const [row] = edit.rows
const bar = { chips: [], commentCount: 0, eventId: 1, readonly: false, regionFk: 1 }
const reacted = { ...bar, chips: [{ count: 1, emoji: '🔥', mine: true, names: ['Ada'] }] }

test('an edit is quiet until somebody reacts, whatever else is not', () => {
  expect(isQuiet(edit)).toBe(true)
  expect(isQuiet({ ...edit, tier: 'standard' })).toBe(false)
})

test('a reaction that is not saved yet counts, in a row and below the rows', () => {
  expect(isQuiet({ ...edit, bars: [bar], rows: [{ ...row, bar }] })).toBe(true)
  expect(isQuiet({ ...edit, rows: [{ ...row, bar: reacted }] })).toBe(false)
  expect(isQuiet({ ...edit, bars: [reacted] })).toBe(false)
})
