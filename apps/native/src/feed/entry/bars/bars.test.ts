import type { EventCardView, EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'
import { expect, test } from 'vitest'
import type { FeedEntity } from '../../rows/entity'
import { cardOf, READER } from '../stories.fixture'
import { barsOf, firstShown } from './bars'

const reactions = [{ emoji: '🔥', userFk: 2, userName: 'Mara' }]
const block = { entity: { name: 'Nordblock' }, objectType: 'block', verb: 'create' } as const
const route = (objectId: number) =>
  ({
    entity: { name: 'Riss' },
    objectId,
    objectType: 'route',
    parent: { id: 5, type: 'block' },
    verb: 'create',
  }) as const
const shown = (view: EventCardView<FeedEntity>) =>
  barsOf(view)
    .filter(({ adds, bar }) => bar.chips.length > 0 || (adds && !bar.readonly))
    .map(({ bar }) => bar.eventId)

test('the one row of an entry has its bar, also before anybody reacted', () => {
  expect(shown(cardOf<FeedEntity>({ ...block, id: 1 }))).toEqual([1])
  expect(shown(cardOf<FeedEntity>({ ...block, id: 1, reactions }))).toEqual([1])
})

test('so has an entry without a row', () => {
  const left = cardOf<FeedEntity>({ id: 1, objectType: 'user', verb: 'leave' })
  expect(left.rows).toHaveLength(0)
  expect(shown(left)).toEqual([1])
})

test('nobody can react to their own entry, whose bar shows once somebody else did', () => {
  const own = { ...block, actor: { id: READER, name: 'Robin' }, actorFk: READER, id: 1 }
  expect(shown(cardOf<FeedEntity>(own))).toEqual([])
  expect(shown(cardOf<FeedEntity>({ ...own, reactions }))).toEqual([1])
})

test('of several rows and of what no row speaks for, only the bars with a reaction show', () => {
  const two = cardOf<FeedEntity>({ ...route(1), id: 1 }, { ...route(2), id: 2, reactions })
  expect(two.rows).toHaveLength(2)
  expect(shown(two)).toEqual([2])
  const leftover: EventReactionBar = { ...two.rows.flatMap(({ bar }) => bar ?? [])[1], eventId: 7 }
  expect(shown({ ...two, bars: [leftover, { ...leftover, chips: [], commentCount: 2, eventId: 8 }] })).toEqual([2, 7])
})

test('a bar without a reaction stays in the list, as its bubble can still be open', () => {
  const two = cardOf<FeedEntity>({ ...route(1), id: 1 }, { ...route(2), id: 2 })
  expect(barsOf(two).map(({ adds, bar }) => [bar.eventId, adds])).toEqual([
    [1, false],
    [2, false],
  ])
})

test('the line stands above the first bar that shows', () => {
  const bar: EventReactionBar = { chips: [], commentCount: 0, eventId: 1, readonly: true, regionFk: 1 }
  const [chip] = cardOf<FeedEntity>({ ...route(1), id: 1, reactions }).rows[0].bar?.chips ?? []
  expect(firstShown([{ adds: true, bar: { ...bar, readonly: false } }])).toBe(0)
  expect(
    firstShown([
      { adds: true, bar },
      { adds: false, bar },
      { adds: true, bar: { ...bar, chips: [chip] } },
    ]),
  ).toBe(2)
})
