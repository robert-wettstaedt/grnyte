import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { afterEach, expect, test } from 'vitest'
import { setLocale } from '../../paraglide/runtime'
import { cardOf, FEED_NOW } from '../entry/stories.fixture'
import type { FeedEntity } from '../rows/entity'
import { endOf, headingOf, listItems } from './items'

const DAY = 86_400_000
const TODAY = Date.UTC(2026, 11, 24)
const on = (id: number, daysAgo: number): EventCardView<FeedEntity> =>
  cardOf<FeedEntity>({ createdAt: FEED_NOW - daysAgo * DAY, id, verb: 'create' })

afterEach(() => setLocale('en', { reload: false }))

test('each day has a heading', () => {
  const views = [on(4, 0), on(3, 0), on(2, 1), on(1, 9)]
  expect(listItems(views)).toEqual([
    { day: TODAY, key: String(TODAY) },
    { key: views[0].id, view: views[0] },
    { key: views[1].id, view: views[1] },
    { day: TODAY - DAY, key: String(TODAY - DAY) },
    { key: views[2].id, view: views[2] },
    { day: TODAY - 9 * DAY, key: String(TODAY - 9 * DAY) },
    { key: views[3].id, view: views[3] },
  ])
  expect(listItems([])).toEqual([])
})

test('a notification has a number as its id, and a key all the same', () => {
  const notification = { createdAt: FEED_NOW, id: 7 }
  expect(listItems([notification])[1]).toEqual({ key: '7', view: notification })
})

test('a heading starts with a large letter', () => {
  expect([0, 1, 3].map((days) => headingOf(TODAY - days * DAY, FEED_NOW))).toEqual(['Today', 'Yesterday', '3 days ago'])
  setLocale('de', { reload: false })
  expect([0, 1, 3].map((days) => headingOf(TODAY - days * DAY, FEED_NOW))).toEqual(['Heute', 'Gestern', 'Vor 3 Tagen'])
})

const OLDER = { asked: false, more: true, offline: false, problem: undefined, reading: false } as const
const PAGE = { cut: false, failed: false, hasMore: false, older: OLDER, state: 'shown' } as const

test("the end of the list offers the device's pages first, and nothing below a list it holds whole", () => {
  expect(endOf(PAGE)).toBeUndefined()
  expect(endOf({ ...PAGE, hasMore: true })).toBe('older')
  expect(endOf({ ...PAGE, failed: true, hasMore: true })).toBe('failed')
  expect(endOf({ ...PAGE, cut: true, failed: true, state: 'failed' })).toBeUndefined()
  expect(endOf({ ...PAGE, hasMore: true, state: 'loading' })).toBeUndefined()
  // Offline the device\'s own pages still come.
  expect(endOf({ ...PAGE, hasMore: true, older: { ...OLDER, offline: true } })).toBe('older')
})

test("where the device's entries end, the list offers the server's, says that it reads or why it cannot", () => {
  const atEnd = { ...PAGE, cut: true }
  expect(endOf(atEnd)).toBe('older')
  expect(endOf({ ...atEnd, older: { ...OLDER, reading: true } })).toBe('reading')
  expect(endOf({ ...atEnd, older: { ...OLDER, offline: true } })).toBe('offline')
  expect(endOf({ ...atEnd, older: { ...OLDER, problem: 'offline' } })).toBe('offline')
  expect(endOf({ ...atEnd, older: { ...OLDER, problem: 'failed' } })).toBe('failed')
})

test("once the server was asked it says where the list ends, whatever the device's page says", () => {
  const asked = { ...OLDER, asked: true }
  expect(endOf({ ...PAGE, hasMore: true, older: asked })).toBe('older')
  expect(endOf({ ...PAGE, older: asked })).toBe('older')
  expect(endOf({ ...PAGE, hasMore: true, older: { ...asked, more: false } })).toBeUndefined()
  // Nothing older is left: being offline takes nothing away.
  expect(endOf({ ...PAGE, older: { ...asked, more: false, offline: true } })).toBeUndefined()
  expect(endOf({ ...PAGE, older: { ...asked, offline: true } })).toBe('offline')
  expect(endOf({ ...PAGE, older: { ...asked, problem: 'failed', reading: true } })).toBe('reading')
})

test('what is newer than the clock of the page is from today', () => {
  expect(headingOf(TODAY + DAY, FEED_NOW)).toBe('Today')
})
