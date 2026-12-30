import { expect, test } from 'vitest'
import { gradesOf } from '../../route/gradesOf.fixture'
import { cardOf } from '../entry/stories.fixture'
import type { FeedEntity } from '../rows/entity'
import { mapOf, spokenPlace, whereOf } from './rules'

const route = (name: string, more: Partial<FeedEntity> = {}) => ({
  entity: { gradeFk: 16, name, places: ['Paese', 'Nordblock'], rating: 2, routeId: 1, ...more },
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
  const gradeOf = gradesOf({ 16: '7A' })
  const said = (view: ReturnType<typeof cardOf<FeedEntity>>, place = '') => spokenPlace(view.rows[0], place, gradeOf)
  expect(said(cardOf<FeedEntity>(route('Riss')), 'Paese, Nordblock')).toBe(
    'Riss, Route, Paese, Nordblock, 2 of 3 stars, 7A',
  )
  expect(said(cardOf<FeedEntity>(route('', { gradeFk: undefined, rating: 0 })))).toBe('Unnamed, Route, No grade')
  const area = { entity: { name: 'Paese', places: [], sector: true }, objectId: 1, objectType: 'area', verb: 'create' }
  expect(said(cardOf<FeedEntity>(area as Parameters<typeof cardOf<FeedEntity>>[0]))).toBe('Paese, Sector')
})

test('only the one new block of an entry has a map', () => {
  const block = (objectId: number, verb: 'create' | 'update', geolocation?: FeedEntity['geolocation']) => ({
    entity: { geolocation, name: `Block ${objectId}`, places: ['Paese'] },
    objectId,
    objectType: 'block' as const,
    parent: { id: 1, type: 'area' as const },
    parentEntity: { name: 'Paese' },
    verb,
  })
  const [here, there] = [
    { estimated: false, lat: 48.1, long: 7.8 },
    { estimated: false, lat: 48.2, long: 7.9 },
  ]
  const maps = (...events: Parameters<typeof cardOf<FeedEntity>>) => {
    const view = cardOf<FeedEntity>(...events)
    return Object.fromEntries(view.rows.map((row) => [row.ref.id, mapOf(row, view)]))
  }
  expect(maps(block(1, 'create', here))).toEqual({ 1: here })
  expect(maps(block(1, 'create'))).toEqual({ 1: undefined })
  expect(maps(block(1, 'update', here))).toEqual({ 1: undefined })
  expect(maps(block(1, 'create', here), block(2, 'update', there))).toEqual({ 1: here, 2: undefined })
  expect(maps(block(1, 'create', here), block(2, 'create', there))).toEqual({ 1: undefined, 2: undefined })
})
