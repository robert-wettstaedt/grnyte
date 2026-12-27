import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { afterEach, expect, test } from 'vitest'
import { setLocale } from '../../paraglide/runtime'
import type { FeedEntity } from '../ascent/entity'
import { cardOf, FEED_NOW } from '../entry/stories.fixture'
import { endOf, headingOf, listItems } from './items'

const DAY = 86_400_000
const TODAY = Date.UTC(2026, 11, 24)
const on = (id: number, daysAgo: number): EventCardView<FeedEntity> =>
  cardOf<FeedEntity>({ createdAt: FEED_NOW - daysAgo * DAY, id, verb: 'create' })

afterEach(() => setLocale('en', { reload: false }))

test('each day has a heading, and its last entry is marked', () => {
  const views = [on(4, 0), on(3, 0), on(2, 1), on(1, 9)]
  expect(listItems(views)).toEqual([
    { day: TODAY, key: String(TODAY) },
    { key: views[0].id, last: false, view: views[0] },
    { key: views[1].id, last: true, view: views[1] },
    { day: TODAY - DAY, key: String(TODAY - DAY) },
    { key: views[2].id, last: true, view: views[2] },
    { day: TODAY - 9 * DAY, key: String(TODAY - 9 * DAY) },
    { key: views[3].id, last: true, view: views[3] },
  ])
  expect(listItems([])).toEqual([])
})

test('a heading starts with a large letter', () => {
  expect([0, 1, 3].map((days) => headingOf(TODAY - days * DAY, FEED_NOW))).toEqual(['Today', 'Yesterday', '3 days ago'])
  setLocale('de', { reload: false })
  expect([0, 1, 3].map((days) => headingOf(TODAY - days * DAY, FEED_NOW))).toEqual(['Heute', 'Gestern', 'Vor 3 Tagen'])
})

test('the end of the list says why there is no more, or how to get more', () => {
  const page = { cut: false, failed: false, hasMore: false, state: 'shown' } as const
  expect(endOf(page)).toBeUndefined()
  expect(endOf({ ...page, hasMore: true })).toBe('older')
  expect(endOf({ ...page, cut: true })).toBe('recentOnly')
  expect(endOf({ ...page, failed: true, hasMore: true })).toBe('failed')
  expect(endOf({ ...page, cut: true, failed: true, state: 'failed' })).toBeUndefined()
  expect(endOf({ ...page, hasMore: true, state: 'loading' })).toBeUndefined()
})

test('what is newer than the clock of the page is from today', () => {
  expect(headingOf(TODAY + DAY, FEED_NOW)).toBe('Today')
})
