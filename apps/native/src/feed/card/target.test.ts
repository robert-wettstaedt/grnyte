import { expect, test } from 'vitest'
import { cardOf } from '../entry/stories.fixture'
import type { FeedEntity } from '../rows/entity'
import { isAscents, isPlaces, leadsTo, targetOf } from './target'

const entity: FeedEntity = { name: 'Nordblock', places: [] }
/** What is left of a place in a file that hangs on it. */
const GONE: FeedEntity = { name: '' }
const about = (objectType: 'area' | 'ascent' | 'block' | 'route' | 'user', objectId = 12) =>
  cardOf<FeedEntity>({ entity, objectId, objectType, verb: objectType === 'user' ? 'accept' : 'create' })

test('an entry about one thing leads to it', () => {
  expect(targetOf(about('area'))).toEqual({ place: 'area-12' })
  expect(targetOf(about('block'))).toEqual({ place: 'block-12' })
  expect(targetOf(about('route'))).toEqual({ page: '/routes/12' })
  const role = cardOf<FeedEntity>({
    changes: [{ columnName: 'role', newValue: 'b', objectId: undefined, objectType: undefined, oldValue: 'a' }],
    entity: { name: 'Lea' },
    objectId: 3,
    objectType: 'user',
  })
  expect(targetOf(role)).toEqual({ page: '/users/3' })
})

test('what is gone, several things or none lead nowhere', () => {
  expect(
    targetOf(cardOf<FeedEntity>({ entity: undefined, objectId: 12, objectType: 'block', verb: 'delete' })),
  ).toBeUndefined()
  const two = cardOf<FeedEntity>(
    { entity, objectId: 1, objectType: 'route', parent: { id: 5, type: 'block' }, verb: 'create' },
    { entity, objectId: 2, objectType: 'route', parent: { id: 5, type: 'block' }, verb: 'create' },
  )
  expect(two.rows).toHaveLength(2)
  expect(targetOf(two)).toBeUndefined()
  const left = cardOf<FeedEntity>({ entity, objectId: 3, objectType: 'user', verb: 'leave' })
  expect(left.rows).toHaveLength(0)
  expect(targetOf(left)).toBeUndefined()
})

test('an import leads nowhere, though its one row carries the newest thing it brought', () => {
  const brought = (objectType: 'ascent' | 'block') =>
    cardOf<FeedEntity>({
      batch: 'a',
      batchSize: 1240,
      entity,
      objectId: 12,
      objectType,
      region: { name: 'Nordwald' },
      verb: 'create',
    })
  expect(brought('block').rows).toHaveLength(1)
  expect(targetOf(brought('block'))).toBeUndefined()
  expect(isAscents(brought('ascent'))).toBe(false)
})

test('only an entry whose rows are all ascents is the ascent card', () => {
  expect(isAscents(about('ascent'))).toBe(true)
  expect(isAscents(about('route'))).toBe(false)
  expect(isAscents(cardOf<FeedEntity>({ objectType: 'user', verb: 'leave' }))).toBe(false)
})

const added = { objectId: 7, objectType: 'route', verb: 'create' } as const
const parent = { id: 7, type: 'route' } as const
const file = (id: string, more: object = {}) =>
  ({ entity, objectId: id, objectType: 'file', parent, verb: 'add', ...more }) as const

test('places are what is new or changed on the map', () => {
  expect(isPlaces(about('area'))).toBe(true)
  expect(isPlaces(about('route'))).toBe(true)
  const block = { id: 5, type: 'block' } as const
  const several = cardOf<FeedEntity>(
    { ...added, entity, parent: block },
    { ...added, entity, objectId: 8, parent: block },
  )
  expect(several.rows).toHaveLength(2)
  expect(isPlaces(several)).toBe(true)
  expect(isPlaces(cardOf<FeedEntity>({ ...added, entity }, file('a')))).toBe(true)
  const pin = { entity, metadata: '{"lat":47,"long":8}', objectId: 3, objectType: 'area', verb: 'add' } as const
  expect(isPlaces(cardOf<FeedEntity>(pin))).toBe(true)
})

test('so is an edit', () => {
  expect(isPlaces(cardOf<FeedEntity>({ ...added, entity, verb: 'update' }))).toBe(true)
})

test('uploads are none, however many, unless the community claims them', () => {
  for (const view of [cardOf<FeedEntity>(file('a')), cardOf<FeedEntity>(file('a'), file('b'))]) {
    expect(view.rows).toMatchObject([{ ref: { type: 'route' } }])
    expect(isPlaces(view)).toBe(false)
  }
  expect(isPlaces(cardOf<FeedEntity>(file('a', { promoted: true })))).toBe(true)
})

test('nothing gone is one, also not where a file keeps it in the entry', () => {
  expect(isPlaces(cardOf<FeedEntity>({ ...added, verb: 'delete' }))).toBe(false)
  const kept = cardOf<FeedEntity>({ ...added, entity: undefined }, file('a', { entity: GONE }))
  expect(kept.rows).toMatchObject([{ state: 'entity' }])
  expect(isPlaces(kept)).toBe(false)
  const claimed = cardOf<FeedEntity>(file('a', { entity: GONE, promoted: true }))
  expect(isPlaces(claimed)).toBe(false)
  expect(leadsTo(claimed.rows[0])).toBeUndefined()
  expect(targetOf(claimed)).toBeUndefined()
})

test('people, ascents and imports are none', () => {
  expect(isPlaces(about('user'))).toBe(false)
  expect(isPlaces(about('ascent'))).toBe(false)
  expect(isPlaces(cardOf<FeedEntity>({ ...added, batch: 'a', batchSize: 9, entity, region: { name: 'N' } }))).toBe(
    false,
  )
})
