import EventFeed from '$lib/components/EventFeed/EventFeed.svelte'
import { EVENT_WINDOW_SQL } from '$lib/powersync/sql'
import { setReadUser } from '$lib/zero/source.powersync.svelte'
// The feed's public result in a PowerSync build: the real twin and `eventFeed`, faked only at the device's
// statements and the server read. A held window of `HELD` events per region and category; past it, the server's.
import { render } from '@testing-library/svelte'
import { flushSync } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { eventFeed } from './feed.svelte'
import { eventList } from './resources.svelte'

const env = vi.hoisted(() => ({ online: { value: true } }))
vi.mock('$lib/state/online.svelte', () => ({ isOnline: () => env.online.value }))
vi.mock('$lib/state/global.svelte', () => ({ getGlobalState: () => ({ user: { id: 1 }, userRegions: [] }) }))
vi.mock('$lib/entities/notification/writes', () => ({ markEventFeedSeen: async () => {} }))
// jsdom has no matchMedia.
vi.mock('$lib/state/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
vi.mock('$lib/entities/topo/resources.svelte', () => ({
  toposByBlockIds: () => ({ data: [], phase: { empty: true, kind: 'answered' } }),
}))
// What the PowerSync build's twin resolver does.
vi.mock('$lib/zero/source.svelte', () => import('$lib/zero/source.powersync.svelte'))
vi.mock('./resources.svelte', () => import('./resources.powersync.svelte'))
// jsdom has no matchMedia, which a component deep under `EventFeed` reads at import.
vi.hoisted(() => {
  window.matchMedia ??= (() => ({ addEventListener() {}, matches: false, removeEventListener() {} })) as never
})

const online = $state({ value: true })
env.online = online

/** Events on the device, newest first: `count` of them, `horizon` when the window ends before the log does. */
const device = { count: 0, fresh: 0, horizon: false }
const card = (n: number) =>
  JSON.stringify({
    actor_fk: 1,
    area: { name: `Area ${n}`, nid: n, region_fk: 1 },
    area_fk: n,
    changes: [],
    created_at: new Date(Date.UTC(2026, 0, 1) + (1000 - n) * 1000).toISOString(),
    nid: n,
    reactions: [],
    region_fk: 1,
    verb: 'update',
  })

const pendingWatches: (() => void)[] = []
/** Every open watch, which a write on the device runs again. */
const liveWatches = new Set<() => void>()
vi.mock('$lib/powersync/db.svelte', async (original) => ({
  ...(await original<object>()),
  getPowerSync: () => database,
  powerSyncOpen: () => true,
  powerSyncStatus: () => ({ forStream: () => ({ subscription: { hasSynced: true } }) }),
  streamConfirmed: () => true,
}))
const database = {
  query: ({ parameters, sql }: { parameters: unknown[]; sql: string }) => ({
    watch: () => {
      const listeners = new Set<{ onData?: (rows: unknown[]) => void }>()
      const state = { data: [] as unknown[], isLoading: true }
      const fire = () => {
        const rows = sql === EVENT_WINDOW_SQL ? windowRows(parameters[6] as number, parameters[4] as null | number) : []
        Object.assign(state, { data: rows, isLoading: false })
        listeners.forEach((listener) => listener.onData?.(rows))
      }
      pendingWatches.push(fire)
      liveWatches.add(fire)
      return {
        close: async () => void liveWatches.delete(fire),
        registerListener: (listener: { onData?: (rows: unknown[]) => void }) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        state,
      }
    },
  }),
}
/** Ids newest first: `fresh` rows newer than the first page (0, -1, ...), then 1 to `count`. */
const windowRows = (limit: number, afterMs: null | number) => {
  const horizon = device.horizon
    ? { horizon_ms: 0, horizon_nid: device.count }
    : { horizon_ms: null, horizon_nid: null }
  const held = Array.from({ length: device.count + device.fresh }, (_, i) => i + 1 - device.fresh)
  const shown = held.filter((n) => afterMs == null || Date.UTC(2026, 0, 1) + (1000 - n) * 1000 > afterMs)
  const cards = shown.slice(0, limit).map((n) => ({ ...horizon, card: card(n) }))
  return cards.length > 0 ? cards : [{ ...horizon, card: null }]
}

/** The server's answers, one per read in order; `undefined` leaves a read unanswered. */
const serverAnswers: ((args: { limit?: number }) => undefined | { id: number }[])[] = []
const asked: { limit?: number }[] = []
vi.mock('$lib/zero/read.remote', () => ({
  readQuery: ({ args }: { args: { limit?: number } }) => {
    const proxy = {
      current: undefined as unknown,
      error: undefined,
      refresh: async () => {
        asked.push(args)
        const answer = (serverAnswers.shift() ?? (() => undefined))(args)
        if (answer == null) return new Promise<never>(() => {})
        proxy.current = answer.map(({ id }) => ({
          actorFk: 1,
          area: { id, name: `Area ${id}`, regionFk: 1 },
          areaFk: id,
          changes: [],
          createdAt: Date.UTC(2026, 0, 1) + (1000 - id) * 1000,
          id,
          reactions: [],
          regionFk: 1,
          verb: 'update',
        }))
      },
    }
    return proxy
  },
}))

/** Lets the device and the server answer what they were asked. */
async function settle(): Promise<void> {
  for (let round = 0; round < 5; round++) {
    pendingWatches.splice(0).forEach((fire) => fire())
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 0))
    flushSync()
  }
}

let feed: ReturnType<typeof eventFeed>
let stop: () => void

beforeEach(() => {
  online.value = true
  Object.assign(device, { count: 0, fresh: 0, horizon: false })
  serverAnswers.length = 0
  asked.length = 0
  setReadUser('reader', async () => 'unreadable')
})

afterEach(() => stop?.())

function openFeed(): void {
  stop = $effect.root(() => {
    feed = eventFeed(() => ({}))
    $effect(() => void [feed.resource.data, feed.resource.phase, feed.hasMore, feed.cut])
  })
}

const ids = () => feed.resource.data.map((item) => item.id)
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

describe('a feed read from the device', () => {
  it('keeps its rows on screen while a load older inside the window reads again', async () => {
    Object.assign(device, { count: 80, horizon: false })
    openFeed()
    await settle()
    expect(ids()).toEqual(range(1, 50))

    feed.loadOlder()
    flushSync()
    expect(ids()).toEqual(range(1, 50))
    await settle()
    expect([ids(), asked]).toEqual([range(1, 80), []])
  })

  it('reads the whole list from the server past the window online, keeping the rows meanwhile', async () => {
    Object.assign(device, { count: 60, horizon: true })
    openFeed()
    await settle()
    expect(ids()).toEqual(range(1, 50))

    serverAnswers.push(() => undefined)
    feed.loadOlder()
    await settle()
    expect([ids(), asked.map((args) => args.limit)]).toEqual([range(1, 50), [100]])
  })

  it('keeps the server rows when the device goes offline, and ends with the line only without them', async () => {
    Object.assign(device, { count: 60, horizon: true })
    openFeed()
    await settle()
    serverAnswers.push((args) => range(1, args.limit!).map((id) => ({ id })))
    feed.loadOlder()
    await settle()
    expect(ids()).toEqual(range(1, 100))

    online.value = false
    await settle()
    expect([ids(), feed.cut, feed.hasMore]).toEqual([range(1, 100), true, false])

    // Further than that, offline: the server's rows stay and the list ends below them.
    feed.loadOlder()
    await settle()
    expect([ids(), feed.cut, feed.hasMore]).toEqual([range(1, 100), true, false])
  })

  it('ends offline where the device rows do, saying older entries need a connection', async () => {
    online.value = false
    Object.assign(device, { count: 60, horizon: true })
    openFeed()
    await settle()
    feed.loadOlder()
    await settle()
    expect([ids(), feed.cut, feed.hasMore, asked]).toEqual([range(1, 60), true, false, []])

    const screen = render(EventFeed, { cut: feed.cut, hasMore: feed.hasMore, views: [] })
    expect(screen.queryByText('Older entries need a connection')).not.toBeNull()
    expect(screen.queryByText('Load older')).toBeNull()
  })

  it('ends a small region offline as it does online', async () => {
    online.value = false
    Object.assign(device, { count: 30, horizon: false })
    openFeed()
    await settle()
    expect([ids(), feed.cut, feed.hasMore]).toEqual([range(1, 30), false, false])
  })

  it('keeps the server rows under new ones when the window moves offline', async () => {
    Object.assign(device, { count: 60, horizon: true })
    openFeed()
    await settle()
    serverAnswers.push((args) => range(1, args.limit!).map((id) => ({ id })))
    feed.loadOlder()
    await settle()
    online.value = false
    await settle()

    // Three events reach the device; taking them in moves the window's mark past the server's answer.
    device.fresh = 3
    liveWatches.forEach((fire) => fire())
    await settle()
    expect(feed.newCount).toBe(3)
    feed.acknowledge()
    await settle()
    expect([ids(), feed.cut, feed.hasMore]).toEqual([range(-2, 100), true, false])
  })
})

describe('an event page read from the device', () => {
  it('waits for the server for an event the device does not hold, offline too', async () => {
    online.value = false
    let page!: ReturnType<typeof eventList>
    stop = $effect.root(() => {
      page = eventList(() => ({ ids: [9], limit: 1 }))
      $effect(() => void [page.data, page.phase])
    })
    await settle()
    expect([page.phase.kind === 'answered', page.data, asked]).toEqual([false, [], []])
  })
})
