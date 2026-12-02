import '$lib/forms/screen.fixture'
import type { NotificationListItem } from '$lib/entities/notification/dto'
import type { QueryPhase } from '$lib/zero/resource.svelte'
import { render } from '@testing-library/svelte'
import { flushSync } from 'svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const inbox = $state({ data: [] as NotificationListItem[], phase: { kind: 'loading' } as QueryPhase })
const sync = $state({ caughtUp: true, user: { id: 3 } as undefined | { id: number } })
const marks = vi.hoisted(() => [] as [number, number | undefined][])

vi.mock('$env/dynamic/public', () => ({ env: {} }))
vi.mock('$lib/entities/notification/resources.svelte', () => ({ notificationList: () => inbox }))
vi.mock('$lib/entities/notification/writes', () => ({
  markNotificationsRead: async (upTo: number, userId: number | undefined) => {
    marks.push([upTo, userId])
  },
}))
vi.mock('$lib/zero/source.svelte', async (original) => ({
  ...(await original<object>()),
  syncCaughtUp: () => sync.caughtUp,
}))
vi.mock('$lib/state/global.svelte', () => ({
  getGlobalState: () => ({
    get user() {
      return sync.user
    },
    userRegions: [{ permissions: [], regionFk: 1 }],
  }),
}))

// Zero hands `created_at` with a fraction; the cursor is its floor.
const NOW = 1_790_000_000_000.7
const cursor = (id: number) => Math.floor(NOW - id * 60_000)

const row = (id: number, readAt?: number): NotificationListItem => ({
  actor: { id: 2, name: 'Bo' },
  actorFk: 2,
  createdAt: NOW - id * 60_000,
  decisionFk: undefined,
  entity: undefined,
  eventFk: undefined,
  id,
  metadata: undefined,
  object: undefined,
  reactionFk: undefined,
  readAt,
  regionFk: 1,
  sourceType: 'mention',
})

const answer = (rows: NotificationListItem[], kind: 'answered' | 'arriving' = 'answered') => {
  inbox.data = rows
  inbox.phase = kind === 'answered' ? { empty: rows.length === 0, kind } : { kind }
  flushSync()
}

// The row's highlight is the only place "new" shows.
const newRows = (container: HTMLElement) =>
  [...container.querySelectorAll('article')].filter((article) => article.className.includes('border-primary-500'))
    .length

beforeEach(() => {
  inbox.data = []
  inbox.phase = { kind: 'loading' }
  marks.length = 0
  sync.caughtUp = true
  sync.user = { id: 3 }
})

it('keeps showing as new what was unread when the inbox first answered, after it comes back read', () => {
  const { container } = render(Page)

  answer([row(1), row(2), row(3, Date.now())])
  expect(newRows(container)).toBe(2)

  answer([row(1, Date.now()), row(2, Date.now()), row(3, Date.now())])
  expect(newRows(container)).toBe(2)
})

it('marks up to the floor of the newest row once the rows are on screen, not while the inbox loads', () => {
  render(Page)
  expect(marks).toEqual([])

  answer([row(1), row(2)])
  expect(marks).toEqual([[cursor(1), 3]])
})

it('marks nothing when no row was shown, on leaving too', () => {
  const { unmount } = render(Page)

  unmount()
  expect(marks).toEqual([])
})

it('marks nothing when nothing held is unread', () => {
  const { unmount } = render(Page)

  answer([row(1, NOW)])
  unmount()
  expect(marks).toEqual([])
})

// Answered too: Zero answers a reconnect at once with last session's rows, so that must neither mark nor end the visit.
it.each(['arriving', 'answered'] as const)('waits for the sync to catch up before marking rows %s', (kind) => {
  sync.caughtUp = false
  render(Page)

  answer([row(1)], kind)
  expect(marks).toEqual([])

  sync.caughtUp = true
  flushSync()
  expect(marks).toEqual([[cursor(1), 3]])
})

it('waits for the user row before marking, so the mark names the reader', () => {
  sync.user = undefined
  render(Page)

  answer([row(1)])
  expect(marks).toEqual([])

  sync.user = { id: 3 }
  flushSync()
  expect(marks).toEqual([[cursor(1), 3]])
})

it('marks again when a newer row lands while the inbox is still arriving', () => {
  render(Page)

  answer([row(2)], 'arriving')
  answer([row(1), row(2, NOW)], 'arriving')
  expect(marks).toEqual([
    [cursor(2), 3],
    [cursor(1), 3],
  ])
})

it('ends the visit at the first settled answer: a row landing later stays unread, on leaving too', () => {
  const { unmount } = render(Page)

  answer([row(1)], 'arriving')
  answer([row(1, NOW)])
  answer([row(0), row(1, NOW)])
  unmount()
  expect(marks).toEqual([[cursor(1), 3]])
})

it('marks what it held on leaving a visit that never settled', () => {
  sync.caughtUp = false
  const { unmount } = render(Page)

  answer([row(1)], 'arriving')
  unmount()
  expect(marks).toEqual([[cursor(1), 3]])
})
