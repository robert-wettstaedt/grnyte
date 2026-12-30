import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createAuth, forgetFailedRenewal } from './client'
import { memoryStore } from './memory.harness'
import { STORAGE_KEY } from './session'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const session = (expiresIn: number) => ({
  access_token: 't',
  expires_at: Math.floor(Date.now() / 1000) + expiresIn,
  expires_in: expiresIn,
  refresh_token: 'r',
  token_type: 'bearer',
  user: { id: 'a' },
})

// The real client in both: the fields it uses have no public name.
it('forgets the failure of a renewal that still runs, and starts none itself', async () => {
  const fetch = vi.fn(async () => {
    throw new TypeError('Network request failed')
  })
  const held = new Map<string, string>()
  const auth = createAuth({ fetch, key: 'k', storage: memoryStore(held), url: 'https://auth.example' })
  // The client renews an expired session it finds at its start, so it gets one after that.
  await auth.initialize()
  await auth.stopAutoRefresh()
  held.set(STORAGE_KEY, JSON.stringify(session(-60)))
  await forgetFailedRenewal(auth)
  expect(fetch).not.toHaveBeenCalled()

  void auth.getSession()
  await vi.advanceTimersByTimeAsync(1)
  const forgotten = forgetFailedRenewal(auth)
  await vi.advanceTimersByTimeAsync(30_000)
  await forgotten
  fetch.mockClear()
  void auth.getSession()
  await vi.advanceTimersByTimeAsync(1)
  expect(fetch).toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(30_000)
})

it('renews an expired session at once after a failed renewal is forgotten, instead of a minute later', async () => {
  let online = false
  const fetch = vi.fn(async () => {
    if (!online) throw new TypeError('Network request failed')
    return Response.json({ ...session(3600), refresh_token: 'r2' })
  })
  const storage = memoryStore(new Map([[STORAGE_KEY, JSON.stringify(session(-60))]]))
  const auth = createAuth({ fetch, key: 'k', storage, url: 'https://auth.example' })
  await auth.stopAutoRefresh()
  const failed = auth.getSession()
  await vi.advanceTimersByTimeAsync(30_000)
  expect((await failed).data.session).toBeNull()

  online = true
  fetch.mockClear()
  expect((await auth.getSession()).data.session).toBeNull()
  expect(fetch).not.toHaveBeenCalled()

  await forgetFailedRenewal(auth)
  expect((await auth.getSession()).data.session?.refresh_token).toBe('r2')
})
