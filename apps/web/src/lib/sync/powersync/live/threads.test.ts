import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const sdk = vi.hoisted(() => {
  const state = {
    account: 'a',
    evicted: [] as number[],
    open: true,
    subscribed: [] as { event: number; options: unknown }[],
    unsubscribed: [] as number[],
  }
  const database = {
    syncStream: (name: string, parameters: { event_id: number }) => ({
      subscribe: async (options: unknown) => {
        state.subscribed.push({ event: parameters.event_id, options })
        return { unsubscribe: () => state.unsubscribed.push(parameters.event_id) }
      },
      unsubscribeAll: async () => void state.evicted.push(parameters.event_id),
    }),
  }
  return Object.assign(state, { database })
})

// The SDK, faked at `syncStream` only.
vi.mock('../db/db.svelte', () => ({
  // As the real one: the account outlives its database by a flush on sign-out.
  closedThreadsKey: () => `grnyte-threads-${sdk.account}`,
  getPowerSync: () => {
    if (!sdk.open) throw new Error('PowerSync is not initialized')
    return sdk.database
  },
  powerSyncOpen: () => sdk.open,
}))

let { holdThread } = await import('./threads')

/** Opens and closes each event's thread in turn, a minute apart. */
async function openAndClose(events: number[]): Promise<void> {
  for (const event of events) {
    holdThread(event)()
    await vi.advanceTimersByTimeAsync(60_000)
  }
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  Object.assign(sdk, { account: 'a', evicted: [], open: true, subscribed: [], unsubscribed: [] })
})

afterEach(() => vi.useRealTimers())

describe('holding a thread', () => {
  it('subscribes to its thread first and for an hour, and releases it on close', async () => {
    const release = holdThread(7)
    await vi.advanceTimersByTimeAsync(0)
    expect(sdk.subscribed).toEqual([{ event: 7, options: { priority: 1, ttl: 3600 } }])
    release()
    await vi.advanceTimersByTimeAsync(0)
    expect(sdk.unsubscribed).toEqual([7])
  })

  it('keeps 20 closed threads, and drops the one closed longest ago when another opens', async () => {
    await openAndClose(range(1, 20))
    expect(sdk.evicted).toEqual([])

    holdThread(21)
    await vi.advanceTimersByTimeAsync(0)
    expect(sdk.evicted).toEqual([1])
  })

  it('counts a reopened thread as closed when it last closed', async () => {
    await openAndClose([...range(1, 20), 1])
    holdThread(21)
    await vi.advanceTimersByTimeAsync(0)
    expect(sdk.evicted).toEqual([2])
  })

  it('never counts open threads against the cap', async () => {
    for (const event of range(1, 30)) holdThread(event)
    await vi.advanceTimersByTimeAsync(0)
    expect(sdk.evicted).toEqual([])
  })

  it("starts another account's device with none closed", async () => {
    await openAndClose(range(1, 20))
    sdk.account = 'b'
    holdThread(21)
    await vi.advanceTimersByTimeAsync(0)
    expect(sdk.evicted).toEqual([])
  })

  it('counts a thread whose page closed while it was open', async () => {
    holdThread(1)
    vi.resetModules()
    ;({ holdThread } = await import('./threads'))
    await vi.advanceTimersByTimeAsync(60_000)
    await openAndClose(range(2, 20))
    holdThread(21)
    await vi.advanceTimersByTimeAsync(0)
    expect(sdk.evicted).toEqual([1])
  })

  it("keeps a thread out of the next account's list when its release comes late", async () => {
    const release = holdThread(21)
    sdk.account = 'b'
    release()
    await vi.advanceTimersByTimeAsync(0)
    expect(localStorage.getItem('grnyte-threads-b')).toBeNull()
  })

  it('neither throws nor evicts when threads close as the account signs out', async () => {
    await openAndClose(range(1, 19))
    const releases = [holdThread(20), holdThread(21)]
    sdk.open = false
    for (const release of releases) expect(release).not.toThrow()
    expect(sdk.evicted).toEqual([])
  })
})
