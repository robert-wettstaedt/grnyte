import { enqueue, queuedWrites } from '@grnyte/shared/queue/queue'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'
import { SyncStreamConnectionMethod } from '@powersync/common'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAuth } from '../auth/client'
import { memoryStore } from '../auth/memory.harness'
import { STORAGE_KEY, type KeyValueStore } from '../auth/session'
import { createStart } from './start'

const AUTH = 'https://auth.example'
const API = 'https://api.example'
const HOUR_S = 3600

type Reply = 'hang' | 'network' | { body?: unknown; status: number }

let dir: string
let sync: Server
/** The `authorization` header of every stream the sync service was asked for; each is held open. */
let streams: string[]
/** Every app request, in order: `renew`, `logout` or `mutate`. */
let calls: string[]
/** The last sign-out request's address: it says which devices the service signs out. */
let logoutUrl = ''
let replies: { logout: Reply; mutate: Reply; renew: Reply }
let held: Map<string, string>
let now: number
let appState: (active: boolean) => void
let signedOut: ReturnType<typeof vi.fn<() => void>>
let outdated: ReturnType<typeof vi.fn<(minVersion: string | undefined) => void>>
let app: ReturnType<typeof createStart>
let aborted: string[]

const session = (userId: string, token = 't', expiresIn = HOUR_S) => ({
  access_token: token,
  expires_at: Math.floor(Date.now() / 1000) + expiresIn,
  expires_in: expiresIn,
  refresh_token: `r-${token}`,
  token_type: 'bearer',
  user: { id: userId },
})
const store = (userId: string, token?: string, expiresIn?: number) =>
  void held.set(STORAGE_KEY, JSON.stringify(session(userId, token, expiresIn)))

const reply = (kind: 'logout' | 'mutate' | 'renew', init?: RequestInit) => {
  calls.push(kind)
  const answer = replies[kind]
  if (answer === 'network') return Promise.reject(new TypeError('Network request failed'))
  if (answer === 'hang') {
    return new Promise<never>((_, reject) =>
      init?.signal?.addEventListener('abort', () => {
        aborted.push(kind)
        reject(new Error('aborted'))
      }),
    )
  }
  return Promise.resolve(new Response(JSON.stringify(answer.body ?? {}), { status: answer.status }))
}
const fetch = ((input: string, init?: RequestInit) => {
  const url = String(input)
  if (url.includes('grant_type=refresh_token')) return reply('renew', init)
  if (url.includes('/logout')) {
    logoutUrl = url
    return reply('logout', init)
  }
  if (url === `${API}/api/sync/mutate`) return reply('mutate', init)
  return Promise.reject(new Error(`unexpected ${url}`))
}) as typeof globalThis.fetch

const files = () => readdirSync(dir)
const count = (kind: string) => calls.filter((call) => call === kind).length
/** A change that is not a read mark; its optimistic row needs data this device does not hold, so it writes none. */
const queue = (name = 'favorites.set') =>
  enqueue(
    app.database()!,
    name,
    sharedQueueable[name]!,
    (name === 'favorites.set' ? { entityId: 1, entityType: 'route', saved: true, userId: 1 } : { upTo: 1 }) as never,
    'a',
  )

const create = (storage: KeyValueStore = memory()) => {
  const auth = createAuth({ fetch, key: 'k', storage, url: AUTH })
  app = createStart({
    apiOrigin: API,
    appState: (listener) => {
      appState = listener
      return () => {}
    },
    auth,
    connection: { crudUploadThrottleMs: 10, retryDelayMs: 50 },
    database: {
      open: (account, schema) =>
        new PowerSyncDatabase({
          database: { dbFilename: `${account}.sqlite`, dbLocation: dir, implementation: { type: 'node:sqlite' } },
          schema,
        }),
      remove: async () => {
        if (removeFails) throw new Error('busy')
        files().forEach((file) => rmSync(join(dir, file)))
      },
    },
    drainMs: 500,
    endpoint: `http://127.0.0.1:${(sync.address() as AddressInfo).port}`,
    fetch,
    now: () => now,
    outdated,
    signedOut,
    store: { clear: async () => held.clear() },
    transport: SyncStreamConnectionMethod.HTTP,
    version: '1.0.0',
  })
  return auth
}
const memory = () => memoryStore(held)
let removeFails = false

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-native-'))
  streams = []
  calls = []
  aborted = []
  replies = { logout: { status: 204 }, mutate: { body: { data: null }, status: 200 }, renew: 'network' }
  held = new Map()
  now = 0
  signedOut = vi.fn<() => void>()
  outdated = vi.fn<(minVersion: string | undefined) => void>()
  sync = createServer((request, response) => {
    if (request.url?.includes('/sync/checkpoint-request')) {
      let body = ''
      request.on('data', (chunk) => (body += chunk))
      const asked = () => (JSON.parse(body) as { checkpoint_request_id: string }).checkpoint_request_id
      const answer = () => response.end(JSON.stringify({ data: { checkpoint_request_id: asked() } }))
      return void request.on('end', () => response.writeHead(200, { 'content-type': 'application/json' }) && answer())
    }
    if (!request.url?.includes('/sync/stream')) return void response.writeHead(404).end()
    streams.push(request.headers.authorization ?? '')
    response.writeHead(200, { 'content-type': 'application/x-ndjson' })
    response.flushHeaders()
  })
  await new Promise<void>((resolve) => sync.listen(0, '127.0.0.1', resolve))
})

afterEach(async () => {
  vi.useRealTimers()
  await app.stop()
  sync.closeAllConnections()
  await new Promise((resolve) => sync.close(resolve))
  rmSync(dir, { force: true, recursive: true })
})

describe('start', () => {
  it('connects with the stored session’s token', async () => {
    store('a', 'token-a')
    create()
    app.start('a')

    await expect.poll(() => streams).toEqual(['Token token-a'])
  })

  it('asks for no stream while the session cannot be read, and wipes nothing', async () => {
    store('a')
    // Locked after the auth client's own first read, whose failure the library leaves unhandled.
    let locked = false
    const readable = memory()
    const auth = create({
      ...readable,
      getItem: (key) => (locked ? Promise.reject(new Error('locked')) : readable.getItem(key)),
    })
    await auth.getSession()
    locked = true
    await app.start('a').waitForReady()
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(streams).toEqual([])
    expect(files()).toContain('a.sqlite')
    expect(held.has(STORAGE_KEY)).toBe(true)
    expect(signedOut).not.toHaveBeenCalled()
  })

  it('asks for no stream with another account’s session', async () => {
    store('b')
    create()
    await app.start('a').waitForReady()
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(streams).toEqual([])
  })

  it('sends a queued write once', async () => {
    store('a')
    create()
    app.start('a')
    await queue()

    await expect.poll(() => queuedWrites(app.database()!)).toBe(0)
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(count('mutate')).toBe(1)
  })
})

describe('transport', () => {
  it('reconnects when switched, and not when set to the one in use', async () => {
    store('a')
    create()
    app.start('a')
    await expect.poll(() => streams.length).toBe(1)

    app.transport(SyncStreamConnectionMethod.HTTP)
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(streams.length).toBe(1)

    // No socket server here: the switch away is seen only by the stream that follows the switch back.
    expect(app.transport(SyncStreamConnectionMethod.WEB_SOCKET)).toBe(SyncStreamConnectionMethod.WEB_SOCKET)
    app.transport(SyncStreamConnectionMethod.HTTP)
    await expect.poll(() => streams.length).toBe(2)
  })
})

describe('return to the foreground', () => {
  const away = (ms: number) => {
    appState(false)
    now += ms
    appState(true)
  }

  it('keeps the stream after 1 s away and connects again after 10 s', async () => {
    store('a')
    create()
    app.start('a')
    await expect.poll(() => streams.length).toBe(1)

    away(1000)
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(streams.length).toBe(1)

    away(10_000)
    await expect.poll(() => streams.length).toBe(2)
  })

  it('sends a write held for an app update again on every return', async () => {
    store('a')
    replies.mutate = { body: { error: { code: 'app_update_required', minVersion: '2.0.0' } }, status: 426 }
    create()
    app.start('a')
    await queue()
    await expect.poll(() => count('mutate')).toBe(1)
    expect(outdated).toHaveBeenCalledWith('2.0.0')
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(count('mutate')).toBe(1)

    away(1000)

    await expect.poll(() => count('mutate')).toBe(2)
    expect(await queuedWrites(app.database()!)).toBe(1)
  })
})

describe('wipe', () => {
  const REFUSED: Reply = { body: { error_code: 'refresh_token_not_found', msg: 'gone' }, status: 400 }
  const cleared = async () => {
    await expect.poll(() => signedOut.mock.calls.length).toBe(1)
    expect(files()).toEqual([])
    expect(held.size).toBe(0)
  }

  it.each([true, false])('clears the device when a renewal is refused for good (write queued: %s)', async (queued) => {
    store('a')
    replies.mutate = 'network'
    const auth = create()
    app.start('a')
    if (queued) await queue()
    await expect.poll(() => streams.length).toBe(1)

    // The token expires; the next read of the session renews it, here from inside `fetchCredentials`.
    store('a', 't', -HOUR_S)
    replies.renew = REFUSED
    replies.mutate = { status: 200 }
    calls = []
    void auth.getSession()

    await cleared()
    expect(count('mutate')).toBe(0)
  })

  it('clears the device when the refusal arrives from inside a running upload', async () => {
    store('a')
    replies.mutate = { status: 401 }
    replies.renew = REFUSED
    create()
    app.start('a')
    await queue()

    await cleared()
    expect(count('mutate')).toBe(1)
  })

  it.each<[string, Reply]>([
    ['429', { body: { error_code: 'over_request_rate_limit' }, status: 429 }],
    ['500', { status: 500 }],
    ['a network error', 'network'],
  ])('keeps the session, the data and the queued write when a renewal is answered %s', async (_, renew) => {
    store('a')
    replies.mutate = 'network'
    const auth = create()
    app.start('a')
    await queue()
    await expect.poll(() => streams.length).toBe(1)

    store('a', 't', -HOUR_S)
    replies.renew = renew
    // The client retries a renewal for 30 s by the clock; an hour passes at its second try.
    vi.useFakeTimers({ toFake: ['Date'] })
    const fetched = vi.fn()
    void auth.getSession().then(fetched)
    await expect.poll(() => count('renew')).toBeGreaterThan(1)
    vi.setSystemTime(Date.now() + HOUR_S * 1000)
    await expect.poll(() => fetched.mock.calls.length, { timeout: 5000 }).toBe(1)

    expect(held.has(STORAGE_KEY)).toBe(true)
    expect(files()).toContain('a.sqlite')
    expect(await queuedWrites(app.database()!)).toBe(1)
    expect(signedOut).not.toHaveBeenCalled()
  })

  it('clears the session and shows sign-in when a file cannot be deleted', async () => {
    store('a')
    create()
    app.start('a')
    removeFails = true

    await app.wipe().catch(() => undefined)
    removeFails = false

    expect(held.size).toBe(0)
    expect(signedOut).toHaveBeenCalledTimes(1)
  })

  it('removes a database file left behind when no session is stored', async () => {
    writeFileSync(join(dir, 'a.sqlite'), '')
    create()

    await app.wipe()

    expect(files()).toEqual([])
  })
})

describe('signOut', () => {
  it('sends a queued write, then signs out locally and clears the device', async () => {
    store('a')
    replies.mutate = 'network'
    create()
    app.start('a')
    await queue()
    replies.mutate = { body: { data: null }, status: 200 }

    expect(await app.signOut()).toBe('signedOut')

    expect(calls.indexOf('mutate')).toBeGreaterThan(-1)
    expect(calls.lastIndexOf('mutate')).toBeLessThan(calls.indexOf('logout'))
    expect(logoutUrl).toContain('scope=local')
    expect(files()).toEqual([])
    expect(held.size).toBe(0)
    expect(signedOut).toHaveBeenCalledTimes(1)
  })

  it.each<[string, Reply]>([
    ['offline', 'network'],
    ['held for an app update', { body: { error: { code: 'app_update_required' } }, status: 426 }],
  ])('answers the changes left and keeps everything while %s', async (_, mutate) => {
    store('a')
    replies.mutate = mutate
    create()
    app.start('a')
    await queue()

    expect(await app.signOut()).toEqual({ left: 1 })

    expect(count('logout')).toBe(0)
    expect(held.has(STORAGE_KEY)).toBe(true)
    expect(await queuedWrites(app.database()!)).toBe(1)
    expect(signedOut).not.toHaveBeenCalled()
  })

  it('discards what is left when told to', async () => {
    store('a')
    replies.mutate = 'network'
    create()
    app.start('a')
    await queue()

    expect(await app.signOut({ discard: true })).toBe('signedOut')
    expect(files()).toEqual([])
    expect(held.size).toBe(0)
  })

  it('asks nothing when only read marks are queued', async () => {
    store('a')
    replies.mutate = 'network'
    create()
    app.start('a')
    await queue('notifications.markRead')

    expect(await app.signOut()).toBe('signedOut')
    expect(files()).toEqual([])
  })

  it.each<[string, Reply]>([
    ['fails', { status: 500 }],
    ['cannot be reached', 'network'],
  ])('clears the device when the sign-out at the service %s', async (_, logout) => {
    store('a')
    replies.logout = logout
    create()
    app.start('a')

    expect(await app.signOut()).toBe('signedOut')
    expect(count('logout')).toBe(1)
    expect(files()).toEqual([])
    expect(held.size).toBe(0)
  })

  it('asks the service once when sign-out is pressed twice', async () => {
    store('a')
    replies.logout = 'hang'
    create()
    app.start('a')

    const [first, second] = await Promise.all([app.signOut(), app.signOut()])

    expect([first, second]).toEqual(['signedOut', 'signedOut'])
    expect(count('logout')).toBe(1)
    expect(signedOut).toHaveBeenCalledTimes(1)
  }, 10_000)

  it('answers an unknown count when the queue cannot be read, and still signs out when told to discard', async () => {
    store('a')
    create()
    await app.start('a').close()

    expect(await app.signOut()).toEqual({ left: 'unknown' })
    expect(await app.signOut({ discard: true })).toBe('signedOut')
    expect(held.size).toBe(0)
    expect(signedOut).toHaveBeenCalledTimes(1)
  })

  it('gives up on a renewal that is never answered, and clears the device', async () => {
    store('a', 't', -HOUR_S)
    replies.renew = 'hang'
    create()
    app.start('a')

    expect(await app.signOut({ discard: true })).toBe('signedOut')

    expect(aborted).toContain('renew')
    expect(held.size).toBe(0)
    expect(files()).toEqual([])
  }, 60_000)

  it('gives up on a sign-out that hangs, and that call is over before sign-in shows', async () => {
    store('a')
    replies.logout = 'hang'
    create()
    app.start('a')

    expect(await app.signOut()).toBe('signedOut')

    // Aborted, so it cannot settle later and remove the next account's session.
    expect(aborted).toEqual(['logout'])
    store('b')
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(held.has(STORAGE_KEY)).toBe(true)
    expect(files()).toEqual([])
  }, 10_000)
})
