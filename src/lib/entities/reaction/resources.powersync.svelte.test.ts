import { flushSync } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Key = string
const key = (name: string, parameters?: null | Record<string, unknown>): Key =>
  parameters == null ? name : `${name}:${JSON.stringify(parameters)}`

// Reactive, so confirming a stream or going offline wakes the resource as the real signals do.
const env = $state({ confirmed: [] as Key[], online: true, synced: [] as Key[] })
const held = vi.hoisted(() => ({ events: [] as number[], released: [] as number[] }))
const watches: { closed: boolean; emit: (rows: unknown[]) => void; parameters: unknown[] }[] = []

vi.mock('$lib/state/online.svelte', async (original) => ({
  ...(await original<object>()),
  isOnline: () => env.online,
}))
vi.mock('$lib/state/global.svelte', () => ({ getGlobalState: () => ({ user: { id: 1 } }) }))
vi.mock('$lib/powersync/threads', () => ({
  holdThread: (event: number) => {
    held.events.push(event)
    return () => held.released.push(event)
  },
}))
// The statement runner and the sync status, faked; the SQL itself is `comments.server.test.ts`'s.
vi.mock('$lib/powersync/db.svelte', async (original) => ({
  ...(await original<object>()),
  getPowerSync: () => ({
    query: ({ parameters }: { parameters: unknown[] }) => ({
      watch: () => {
        const listeners = new Set<{ onData?: (rows: unknown[]) => void }>()
        const watch = {
          closed: false,
          emit: (rows: unknown[]) => listeners.forEach((l) => l.onData?.(rows)),
          parameters,
        }
        watches.push(watch)
        return {
          close: async () => void (watch.closed = true),
          registerListener: (listener: { onData?: (rows: unknown[]) => void }) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
          },
          state: { data: [], isLoading: true },
        }
      },
    }),
  }),
  powerSyncOpen: () => true,
  powerSyncStatus: () => ({
    forStream: ({ name, parameters }: { name: string; parameters: null | Record<string, unknown> }) => ({
      subscription: { hasSynced: env.synced.includes(key(name, parameters)) },
    }),
  }),
  streamConfirmed: (name: string, parameters?: Record<string, unknown>) =>
    env.confirmed.includes(key(name, parameters)),
}))
vi.mock('$lib/state/pill.svelte', async (original) => {
  const actual = await original<typeof import('$lib/state/pill.svelte')>()
  const surface = new actual.PillSurface()
  return { ...actual, pillSurface: () => surface }
})

const { commentList } = await import('./resources.powersync.svelte')

const THREAD = key('thread', { event_id: 9 })
const root = (nid: number, body: string) => ({
  body,
  children: [],
  created_at: `2026-12-01T10:00:0${nid}.000Z`,
  nid,
  type: 'comment',
  user: { nid: 1, username: 'ada' },
  user_fk: 1,
})
/** What `COMMENTS_SQL` answers: one row, the count beside every root, newest first. */
const answer = (
  count: null | number,
  roots: ({ pending?: number } & ReturnType<typeof root>)[] = [root(2, 'Newer'), root(1, 'Older')],
) => [{ comment_count: count, roots: JSON.stringify(roots) }]

let cleanup: () => void
let limit = $state(2)
let thread: ReturnType<typeof commentList>

const open = () => {
  cleanup = $effect.root(() => {
    thread = commentList(() => ({ eventId: 9, limit }))
  })
  flushSync()
}
const emit = (rows: unknown[]) => {
  watches
    .filter((watch) => !watch.closed)
    .at(-1)!
    .emit(rows)
  flushSync()
}
const set = (next: Partial<typeof env>) => {
  Object.assign(env, next)
  flushSync()
}
const bodies = () => thread.data.map((comment) => comment.body)

beforeEach(() => {
  Object.assign(env, { confirmed: [], online: true, synced: [] })
  Object.assign(held, { events: [], released: [] })
  limit = 2
  watches.length = 0
})

afterEach(() => cleanup())

describe('a thread online', () => {
  it('holds its thread while open and releases it on close', () => {
    open()
    expect(held.events).toEqual([9])
    cleanup()
    cleanup = () => {}
    expect(held.released).toEqual([9])
  })

  it('reads loading until the thread and its authors are confirmed, never empty before', () => {
    open()
    emit(answer(2, []))
    expect(thread.phase).toEqual({ kind: 'loading' })

    // The thread synced first; the authors' rows have not.
    set({ confirmed: [THREAD], synced: [THREAD] })
    emit(answer(2))
    expect(thread.phase).toEqual({ kind: 'loading' })

    set({ confirmed: [THREAD, 'members'], synced: [THREAD, 'members'] })
    emit(answer(2))
    expect(thread.phase).toEqual({ empty: false, kind: 'answered' })
    expect(bodies()).toEqual(['Older', 'Newer'])
  })

  it('reads loading, not a blank thread, while one synced before a reload is confirmed again', () => {
    set({ synced: [THREAD, 'members'] })
    open()
    emit(answer(0, []))
    expect(thread.phase).toEqual({ kind: 'loading' })
  })

  it('answers an empty thread as empty once confirmed', () => {
    set({ confirmed: [THREAD, 'members'], synced: [THREAD, 'members'] })
    open()
    emit(answer(0, []))
    expect(thread.phase).toEqual({ empty: true, kind: 'answered' })
  })

  it('keeps the comments on screen when "load earlier" grows the window', () => {
    set({ confirmed: [THREAD, 'members'], synced: [THREAD, 'members'] })
    limit = 1
    open()
    emit(answer(2))
    expect(bodies()).toEqual(['Newer'])

    limit = 2
    flushSync()
    expect([thread.phase, bodies()]).toEqual([{ empty: false, kind: 'answered' }, ['Older', 'Newer']])
  })
})

describe('a thread offline', () => {
  beforeEach(() => set({ online: false, synced: ['members'] }))

  it('reads a held thread from the device', () => {
    set({ synced: [THREAD, 'members'] })
    open()
    emit(answer(2))
    expect([thread.phase, bodies()]).toEqual([{ empty: false, kind: 'answered' }, ['Older', 'Newer']])
  })

  it('answers "no comments yet" for a thread it never held whose card counts none', () => {
    open()
    emit(answer(0, []))
    expect(thread.phase).toEqual({ empty: true, kind: 'answered' })
  })

  it('says "Not downloaded" for a thread it never held whose card counts comments', () => {
    open()
    emit(answer(3, []))
    expect(thread.phase).toEqual({ excluded: false, kind: 'unavailable' })
  })

  it('shows a comment posted on the device in a thread it never held, in place of "no comments yet"', () => {
    open()
    emit(answer(0, [{ ...root(-5, 'Mine'), pending: 1 }]))
    expect([thread.phase, bodies(), thread.data[0]?.pending]).toEqual([
      { empty: false, kind: 'answered' },
      ['Mine'],
      true,
    ])
  })

  it('keeps "Not downloaded" over a thread with comments elsewhere, with the device own below it', () => {
    open()
    emit(answer(3, [{ ...root(-5, 'Mine'), pending: 1 }]))
    expect([thread.phase, bodies()]).toEqual([{ excluded: false, kind: 'unavailable' }, ['Mine']])
  })

  it('says offline for an event it does not hold', () => {
    open()
    emit(answer(null, []))
    expect(thread.phase).toEqual({ excluded: true, kind: 'unavailable' })
  })
})
