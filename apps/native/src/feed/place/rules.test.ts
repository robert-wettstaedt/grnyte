import { expect, test } from 'vitest'
import { cardOf } from '../entry/stories.fixture'
import type { FeedEntity } from '../rows/entity'
import { spokenPlace, whereOf } from './rules'

const route = (name: string, more: Partial<FeedEntity> = {}) => ({
  entity: { gradeFk: 16, name, places: ['Paese', 'Nordblock'], rating: 2, ...more },
  objectId: name.length,
  objectType: 'route' as const,
  parent: { id: 5, type: 'block' as const },
  parentEntity: { name: 'Nordblock' },
  verb: 'create' as const,
})
const where = (view: ReturnType<typeof cardOf<FeedEntity>>) => view.rows.map((row) => whereOf(row, view))

test('one place says where it lies', () => {
  expect(where(cardOf<FeedEntity>(route('Riss')))).toEqual(['Paese, Nordblock'])
  expect(where(cardOf<FeedEntity>(route('Riss', { places: [] })))).toEqual([''])
})

test('several do not repeat the place that their sentence names', () => {
  const view = cardOf<FeedEntity>(route('Riss'), route('Platte'))
  expect(view.entityName).toBe('Nordblock')
  expect(where(view)).toEqual(['', ''])
  expect(where({ ...view, entityName: 'Paese' })).toEqual(['Paese, Nordblock', 'Paese, Nordblock'])
})

test('several say where they lie when their sentence names no place', () => {
  const removed = (name: string) => ({
    ...route(name),
    changes: [{ columnName: 'file', newValue: undefined, objectId: undefined, objectType: undefined, oldValue: 'a' }],
    verb: 'remove' as const,
  })
  const view = cardOf<FeedEntity>(removed('Riss'), removed('Platte'))
  expect(view.headline.key).toBe('events_groupFilesRemoved')
  expect(where(view)).toEqual(['Paese, Nordblock', 'Paese, Nordblock'])
})

test('a screen reader hears what it is, where, and how it is rated', () => {
  const gradeOf = (id: number) => (id === 16 ? '7A' : undefined)
  const said = (view: ReturnType<typeof cardOf<FeedEntity>>, place = '') => spokenPlace(view.rows[0], place, gradeOf)
  expect(said(cardOf<FeedEntity>(route('Riss')), 'Paese, Nordblock')).toBe(
    'Riss, Route, Paese, Nordblock, 2 of 3 stars, 7A',
  )
  expect(said(cardOf<FeedEntity>(route('', { gradeFk: undefined, rating: 0 })))).toBe('Unnamed, Route')
  const area = { entity: { name: 'Paese', places: [], sector: true }, objectId: 1, objectType: 'area', verb: 'create' }
  expect(said(cardOf<FeedEntity>(area as Parameters<typeof cardOf<FeedEntity>>[0]))).toBe('Paese, Sector')
})
