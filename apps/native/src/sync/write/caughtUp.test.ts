import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { caughtUp } from './caughtUp'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** A database whose checkpoint arrives when `arrive` is called, or fails with `fail`. */
const database = ({ connected = true, request = 'ok' as 'fails' | 'ok' } = {}) => {
  const state = { aborted: false, arrive: () => {}, fail: (_error: Error) => {}, requests: 0 }
  const db = {
    connected,
    requestCheckpoint: async () => {
      state.requests++
      if (request === 'fails') throw new Error('no service')
      return {
        hasSynced: false,
        waitForSync: ({ signal }: { signal?: AbortSignal } = {}) =>
          new Promise<void>((resolve, reject) => {
            state.arrive = resolve
            state.fail = reject
            signal?.addEventListener('abort', () => void (state.aborted = true))
          }),
      }
    },
  }
  return { db, state }
}

/** Whether `waiting` has settled by now. */
const settled = async (waiting: Promise<void>) => {
  let done = false
  void waiting.then(() => void (done = true))
  await vi.advanceTimersByTimeAsync(0)
  return done
}

it('waits until the requested checkpoint has arrived', async () => {
  const { db, state } = database()
  const waiting = caughtUp(db)

  expect(await settled(waiting)).toBe(false)
  state.arrive()

  expect(await settled(waiting)).toBe(true)
})

it('ends after its limit and lets go of the wait', async () => {
  const { db, state } = database()
  const waiting = caughtUp(db, 5000)

  await vi.advanceTimersByTimeAsync(4999)
  expect(await settled(waiting)).toBe(false)
  await vi.advanceTimersByTimeAsync(1)

  expect(await settled(waiting)).toBe(true)
  expect(state.aborted).toBe(true)
})

it('asks for nothing while the sync is not connected', async () => {
  const { db, state } = database({ connected: false })

  await caughtUp(db)

  expect(state.requests).toBe(0)
})

it('asks again while the request fails, until its limit', async () => {
  const { db, state } = database({ request: 'fails' })
  const waiting = caughtUp(db, 1000)

  await vi.advanceTimersByTimeAsync(999)
  expect(await settled(waiting)).toBe(false)
  expect(state.requests).toBeGreaterThan(1)
  await vi.advanceTimersByTimeAsync(1)

  expect(await settled(waiting)).toBe(true)
})

it('waits again for the same checkpoint after a sync error, and settles once it arrived', async () => {
  const { db, state } = database()
  const waiting = caughtUp(db)
  await vi.advanceTimersByTimeAsync(0)

  state.fail(new Error('an error from before the write'))
  await vi.advanceTimersByTimeAsync(250)
  expect(await settled(waiting)).toBe(false)
  state.arrive()

  expect(await settled(waiting)).toBe(true)
  expect(state.requests).toBe(1)
})

it('settles once the sync is no longer connected', async () => {
  const { db, state } = database()
  const waiting = caughtUp(db)
  await vi.advanceTimersByTimeAsync(0)

  db.connected = false
  state.fail(new Error('download failed'))
  await vi.advanceTimersByTimeAsync(250)

  expect(await settled(waiting)).toBe(true)
})
