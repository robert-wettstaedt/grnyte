import { expect, test } from 'vitest'
import type { FeedEntity } from '../ascent/entity'
import { cardOf } from '../entry/stories.fixture'
import { isAscents, targetOf } from './target'

const entity: FeedEntity = { name: 'Nordblock' }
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
  expect(targetOf(role)).toEqual({ gap: 'user-page' })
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
