import { enqueue, queuedWrites } from '@grnyte/shared/queue/queue'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'
import { SyncStreamConnectionMethod } from '@powersync/common'
import { PowerSyncDatabase } from '@powersync/node'
import { createLiveQueryCollection } from '@tanstack/db'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAuth } from '../auth/client'
import { memoryStore } from '../auth/memory.harness'
import { STORAGE_KEY, type KeyValueStore } from '../auth/session'
import { createStart, type StartDeps } from './start'

const AUTH = 'https://auth.example'
const API = 'https://api.example'
const HOUR_S = 3600
/** How long the sync may stay silent after an upload: long enough for a slow CI machine to confirm one in time. */
const WAIT = 2000

type Answer = { body?: unknown; status: number }
type Reply = 'hang' | 'network' | Answer | Promise<Answer>

let dir: string
let sync: Server
/** The `authorization` header of every stream the sync service was asked for; each is held open. */
let streams: string[]
/** Every app request, in order: `renew`, `logout` or `mutate`. */
let calls: string[]
/** The last sign-out request's address: it says which devices the service signs out. */
let logoutUrl = ''
let replies: { logout: Reply; mutate: Reply; renew: Reply }
/** What each write was sent with. */
let mutations: RequestInit[]
let held: Map<string, string>
let now: number
let appState: (active: boolean) => void
let network: (state: string, reachable: boolean) => void
let dropConnections: ReturnType<typeof vi.fn<() => void>>
let forgetFailedRenewal: ReturnType<typeof vi.fn<() => Promise<void>>>
/** The checkpoint the app asked for last. */
let requested: string | undefined
/** Whether the sync service refuses new streams. */
let down: boolean
/** Writes a line to the newest stream, as the service. */
let line: (value: object) => void
let signedOut: ReturnType<typeof vi.fn<StartDeps['signedOut']>>
let outdated: ReturnType<typeof vi.fn<(minVersion: string | undefined) => void>>
let refused: ReturnType<typeof vi.fn<StartDeps['refused']>>
let clearImages: ReturnType<typeof vi.fn<() => Promise<void>>>
let remind: ReturnType<typeof vi.fn<(queued: number) => void>>
let app: ReturnType<typeof createStart>
let aborted: string[]
/** Aborted once the test has ended. */
let ended: AbortController
/** What the screens do when told to go. */
let leave: () => void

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
    // This test's list: the abort may come in a later test.
    const list = aborted
    return new Promise<never>((_, reject) =>
      init?.signal?.addEventListener('abort', () => {
        list.push(kind)
        reject(new Error('aborted'))
      }),
    )
  }
  return Promise.resolve(answer).then(({ body, status }) => new Response(JSON.stringify(body ?? {}), { status }))
}
const fetch = ((input: string, init?: RequestInit) => {
  const url = String(input)
  if (url.includes('grant_type=refresh_token')) return reply('renew', init)
  if (url.includes('grant_type=password')) return Promise.resolve(Response.json(session('b', 'token-b')))
  if (url.includes('/logout')) {
    logoutUrl = url
    return reply('logout', init)
  }
  if (url === `${API}/api/sync/mutate`) {
    mutations.push(init ?? {})
    return reply('mutate', init)
  }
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

const UPDATE_REQUIRED: Reply = { body: { error: { code: 'app_update_required', minVersion: '2.0.0' } }, status: 426 }
/** Account `a` started with one change queued, whose send is answered `mutate`. */
const startQueued = async (mutate: Reply) => {
  store('a')
  replies.mutate = mutate
  create()
  app.start('a')
  await queue()
}

const create = (storage: KeyValueStore = memory()) => {
  // A wipe can still run when its test has ended: it must not reach the next one's files and session.
  const own = { dir, held }
  const { signal } = ended
  // A renewal is tried again for 30 s: answered in a later test, it would count there and end this session late.
  const answered: typeof fetch = (input, init) => (signal.aborted ? new Promise(() => {}) : fetch(input, init))
  const auth = createAuth({ fetch: answered, key: 'k', storage, url: AUTH })
  auths.push(auth)
  app = createStart({
    apiOrigin: API,
    appState: (listener) => {
      appState = listener
      return () => {}
    },
    auth,
    catchUpMs: 300,
    checkMs: 300,
    clearImages,
    confirmMs: WAIT,
    connection: { crudUploadThrottleMs: 10, retryDelayMs: 50 },
    database: {
      open: (account, schema) =>
        new PowerSyncDatabase({
          database: { dbFilename: `${account}.sqlite`, dbLocation: own.dir, implementation: { type: 'node:sqlite' } },
          schema,
        }),
      remove: async () => {
        if (removeFails) throw new Error('busy')
        readdirSync(own.dir).forEach((file) => rmSync(join(own.dir, file)))
      },
    },
    drainMs: 500,
    dropConnections,
    endpoint: `http://127.0.0.1:${(sync.address() as AddressInfo).port}`,
    fetch: answered,
    forgetFailedRenewal,
    language: () => 'en',
    leaveMs: 500,
    leaving: () => {
      if (!signal.aborted) leave()
    },
    network: (listener) => void (network = listener),
    now: () => now,
    outdated,
    refused,
    remind,
    signedOut,
    store: { clear: async () => own.held.clear() },
    transport: SyncStreamConnectionMethod.HTTP,
    version: '1.0.0',
  })
  return auth
}
const memory = () => memoryStore(held)
let removeFails = false
/** Every auth client of the test: each renews on a 30 s timer that outlives its test and logs into a later one. */
const auths: Array<ReturnType<typeof createAuth>> = []

beforeEach(async () => {
  ended = new AbortController()
  dir = mkdtempSync(join(tmpdir(), 'grnyte-native-'))
  streams = []
  calls = []
  mutations = []
  aborted = []
  leave = () => {}
  replies = { logout: { status: 204 }, mutate: { body: { data: null }, status: 200 }, renew: 'network' }
  held = new Map()
  now = 0
  signedOut = vi.fn<StartDeps['signedOut']>()
  outdated = vi.fn<(minVersion: string | undefined) => void>()
  refused = vi.fn<StartDeps['refused']>()
  remind = vi.fn<(queued: number) => void>()
  clearImages = vi.fn(async () => {})
  dropConnections = vi.fn<() => void>()
  forgetFailedRenewal = vi.fn(async () => {})
  requested = undefined
  down = false
  sync = createServer((request, response) => {
    if (request.url?.includes('/sync/checkpoint-request')) {
      let body = ''
      request.on('data', (chunk) => (body += chunk))
      const asked = () => (JSON.parse(body) as { checkpoint_request_id: string }).checkpoint_request_id
      const answer = () => {
        requested = asked()
        response.end(JSON.stringify({ data: { checkpoint_request_id: requested } }))
      }
      return void request.on('end', () => response.writeHead(200, { 'content-type': 'application/json' }) && answer())
    }
    if (!request.url?.includes('/sync/stream')) return void response.writeHead(404).end()
    if (down) return void response.writeHead(503).end()
    streams.push(request.headers.authorization ?? '')
    response.writeHead(200, { 'content-type': 'application/x-ndjson' })
    // As the real service: PowerSync tries an upload that failed before the stream was up again at the first line.
    response.write('{"token_expires_in":3600}\n')
    line = (value) => void response.write(`${JSON.stringify(value)}\n`)
  })
  await new Promise<void>((resolve) => sync.listen(0, '127.0.0.1', resolve))
})

afterEach(async () => {
  vi.useRealTimers()
  // This test's own: past the hook's limit the rest still runs, beside the next test.
  const own = { app, dir, ended, sync }
  try {
    await Promise.all(auths.splice(0).map((auth) => auth.stopAutoRefresh()))
    await own.app.stop()
  } finally {
    // After the stop, which can wait for a renewal's answer.
    own.ended.abort()
    own.sync.closeAllConnections()
    await new Promise((resolve) => own.sync.close(resolve))
    rmSync(own.dir, { force: true, recursive: true })
  }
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

it('lets go of the answers kept for an Undo that the last run still offered', async () => {
  store('a')
  create()
  await app.start('a').execute("insert into undo_pins (id, created_at) values ('w', 'x')")
  await app.stop()
  const again = app.start('a')
  await expect.poll(() => again.getAll('select id from undo_pins')).toEqual([])
})

describe('write', () => {
  it('sends a write that no queue knows as the open account, and answers the server’s data', async () => {
    store('a', 'token-a')
    replies.mutate = { body: { data: { id: 7 } }, status: 200 }
    create()
    app.start('a')

    expect(await app.write()!('areas.deleteParking', { id: 7 })).toEqual({ data: { id: 7 }, status: 'saved' })

    const [{ body, headers }] = mutations
    expect(JSON.parse(String(body))).toMatchObject({ args: { id: 7 }, name: 'areas.deleteParking' })
    expect(headers).toMatchObject({
      'accept-language': 'en',
      authorization: 'Bearer token-a',
      'x-app-version': '1.0.0',
    })
    expect(await queuedWrites(app.database()!)).toBe(0)
  })

  it('answers a refusal', async () => {
    store('a')
    replies.mutate = { body: { field: null, message: 'areas_notFound' }, status: 404 }
    create()
    app.start('a')

    expect(await app.write()!('areas.deleteParking', { id: 7 })).toEqual({
      message: 'areas_notFound',
      status: 'refused',
    })
  })

  it('answers offline and sends nothing once a connection attempt has failed', async () => {
    store('a')
    down = true
    create()
    app.start('a')
    await expect.poll(() => app.database()!.currentStatus.dataFlowStatus.downloadError).toBeDefined()

    expect(await app.write()!('areas.deleteParking', { id: 7 })).toEqual({ status: 'offline' })
    expect(count('mutate')).toBe(0)
  })

  it('sends nothing for the account before once another one is open', async () => {
    store('a', 'token-a')
    create()
    app.start('a')
    const write = app.write()!
    await app.stop()
    store('b', 'token-b')
    app.start('b')

    expect((await write('areas.deleteParking', { id: 7 })).status).not.toBe('saved')
    expect(count('mutate')).toBe(0)
  })

  it('has no write with no account open', () => {
    create()

    expect(app.write()).toBeUndefined()
  })
})

describe('openedAt', () => {
  it('is when the database opened, in whole seconds, also after a run in the background opened it', async () => {
    create()
    now = 1_700
    app.start('a')
    now = 9_000
    app.start('a')
    expect(app.openedAt()).toBe(1_000)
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
    await startQueued(UPDATE_REQUIRED)
    await expect.poll(() => count('mutate')).toBe(1)
    expect(outdated).toHaveBeenCalledWith('2.0.0')
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(count('mutate')).toBe(1)

    away(1000)

    await expect.poll(() => count('mutate')).toBe(2)
    expect(await queuedWrites(app.database()!)).toBe(1)
  })
})

describe('network', () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 200))
  /** Account `a` connected, in network `first` if the system has named one. */
  const started = async (first?: string) => {
    store('a')
    create()
    if (first != null) network(first, true)
    app.start('a')
    await expect.poll(() => streams.length).toBe(1)
    // The service sees the stream before the database counts as connected.
    await expect.poll(() => app.database()?.connected).toBe(true)
  }

  it('connects again when the state changes, over new connections, and not when it is told again', async () => {
    await started('WIFI')

    network('WIFI', true)
    await settle()
    expect(streams.length).toBe(1)
    expect(dropConnections).not.toHaveBeenCalled()
    expect(forgetFailedRenewal).not.toHaveBeenCalled()

    // Dropped first: the disconnect waits for what still runs on them.
    dropConnections.mockImplementation(() => expect(app.database()?.connected).toBe(true))
    // Last: a renewal still running until then fails, and that would count for a minute.
    forgetFailedRenewal.mockImplementation(async () =>
      expect([app.database()?.connected, streams.length]).toEqual([false, 1]),
    )
    network('CELLULAR', true)
    await expect.poll(() => streams.length).toBe(2)
    expect(dropConnections).toHaveBeenCalledOnce()
    expect(forgetFailedRenewal).toHaveBeenCalledOnce()
  })

  it('connects only once a failed renewal is forgotten, which waits for one that still runs', async () => {
    await started()
    let forgotten!: () => void
    forgetFailedRenewal.mockReturnValue(new Promise((resolve) => (forgotten = resolve)))

    network('NONE', false)
    await expect.poll(() => app.database()?.connected).toBe(false)
    await settle()
    const early = streams.length
    forgotten()
    await expect.poll(() => streams.length).toBe(2)
    expect(early).toBe(1)
  })

  it('only remembers the first state, unless there is no internet', async () => {
    await started()
    network('WIFI', true)
    await settle()
    expect(dropConnections).not.toHaveBeenCalled()

    await app.stop()
    create()
    app.start('a')
    await expect.poll(() => streams.length).toBe(2)
    network('NONE', false)
    expect(dropConnections).toHaveBeenCalledOnce()
  })

  it('leaves a stopped account alone', async () => {
    await started('WIFI')
    await app.stop()

    network('NONE', false)
    await settle()
    expect(streams.length).toBe(1)
    expect(dropConnections).not.toHaveBeenCalled()
  })
})

describe('an upload the sync does not confirm', () => {
  const settle = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  const bucket = (count: number) => ({ bucket: 'b', checksum: 0, count, priority: 3, subscriptions: [] })
  /** The checkpoint the app asked for after its upload, with nothing new in it. */
  const confirm = async (after?: string) => {
    await expect.poll(() => requested).not.toBe(after)
    const before = app.database()!.currentStatus.lastSyncedAt
    line({ checkpoint: { buckets: [], last_op_id: '1', streams: [], write_checkpoint: requested } })
    line({ checkpoint_complete: { last_op_id: '1' } })
    await expect.poll(() => app.database()!.currentStatus.lastSyncedAt).not.toEqual(before)
  }
  const download = (from: number, to: number) =>
    line({
      data: {
        after: String(from),
        bucket: 'b',
        data: Array.from({ length: to - from }, (_, i) => ({ checksum: 0, op: 'CLEAR', op_id: String(from + i + 1) })),
        has_more: true,
        next_after: String(to),
      },
    })
  const uploaded = async () => {
    await queue()
    await expect.poll(() => queuedWrites(app.database()!)).toBe(0)
  }
  const connected = async () => {
    store('a')
    create()
    app.start('a')
    await expect.poll(() => app.database()!.connected).toBe(true)
  }

  it('connects again once', async () => {
    await connected()
    await uploaded()

    await expect.poll(() => streams.length).toBe(2)
    expect(dropConnections).toHaveBeenCalledOnce()
    await settle(2 * WAIT)
    expect(streams.length).toBe(2)
  })

  it('keeps the stream when a checkpoint comes, one without changes too', async () => {
    await connected()
    const asked = requested
    await uploaded()
    await confirm(asked)

    await settle(2 * WAIT)
    expect(streams.length).toBe(1)
  })

  it('keeps the stream while a download goes on, and connects again when it stalls', async () => {
    await connected()
    await uploaded()
    line({ checkpoint: { buckets: [bucket(100)], last_op_id: '100', streams: [] } })
    for (let step = 0; step < 8; step++) {
      download(step * 5, step * 5 + 5)
      await settle(WAIT / 3)
    }
    expect(streams.length).toBe(1)

    await expect.poll(() => streams.length).toBe(2)
  })

  it('connects again when a checkpoint held back by a queued write is the last thing that came', async () => {
    let answer = (_: Answer) => {}
    replies.mutate = new Promise((resolve) => (answer = resolve))
    await connected()
    await queue()
    await expect.poll(() => count('mutate')).toBe(1)
    line({ checkpoint: { buckets: [bucket(5)], last_op_id: '5', streams: [] } })
    download(0, 5)
    line({ checkpoint_complete: { last_op_id: '5' } })
    await expect.poll(() => app.database()!.currentStatus.dataFlowStatus.downloading).toBe(true)
    answer({ body: { data: null }, status: 200 })

    await expect.poll(() => streams.length).toBe(2)
  })

  it('leaves a later write alone that is still on its way', async () => {
    await connected()
    await uploaded()
    replies.mutate = 'hang'
    await queue()

    await settle(2 * WAIT)
    expect(await queuedWrites(app.database()!)).toBe(1)
    expect(dropConnections).not.toHaveBeenCalled()
  })

  it('connects once when the network changes meanwhile', async () => {
    await connected()
    network('WIFI', true)
    await uploaded()
    network('CELLULAR', true)
    await expect.poll(() => streams.length).toBe(2)

    await settle(2 * WAIT)
    expect(streams.length).toBe(2)
  })

  it('does nothing without a connection, which is tried again anyway', async () => {
    await connected()
    await uploaded()
    down = true
    sync.closeAllConnections()

    await settle(2 * WAIT)
    expect(app.database()!.connected).toBe(false)
    expect(dropConnections).not.toHaveBeenCalled()
  })

  it('gives an upload right after a confirmed one its own full wait', async () => {
    await connected()
    const asked = requested
    await uploaded()
    await confirm(asked)
    await settle(WAIT / 2)
    const from = Date.now()
    await uploaded()

    await expect.poll(() => streams.length).toBe(2)
    expect(Date.now() - from).toBeGreaterThan(WAIT - 50)
  })

  it('leaves a stopped account alone', async () => {
    await connected()
    await uploaded()
    await app.stop()

    await settle(2 * WAIT)
    expect(streams.length).toBe(1)
    expect(dropConnections).not.toHaveBeenCalled()
  })
})

describe('background', () => {
  it('opens the account’s database, sends a queued write and answers that none is left', async () => {
    await startQueued('network')
    await expect.poll(() => count('mutate')).toBeGreaterThan(0)
    await app.stop()
    replies.mutate = { body: { data: null }, status: 200 }
    calls = []

    expect(await app.background('a', 500)).toBe(0)
    expect(count('mutate')).toBe(1)
  })

  it('connects again on the next return when the database was first opened off screen', async () => {
    store('a')
    create()
    await app.background('a', 100)
    await expect.poll(() => streams.length).toBe(1)

    now += 60_000
    appState(true)

    await expect.poll(() => streams.length).toBe(2)
  })

  it('connects an open database again for the run, since a suspended app’s stream may be dead, and on the next return', async () => {
    store('a')
    create()
    app.start('a')
    await expect.poll(() => streams.length).toBe(1)
    await app.background('a', 100)
    await expect.poll(() => streams.length).toBe(2)

    now += 60_000
    appState(true)

    await expect.poll(() => streams.length).toBe(3)
  })

  it('opens nothing while the device is being cleared', async () => {
    store('a')
    create()
    app.start('a')
    const wiped = app.wipe()

    expect(await app.background('a', 100)).toBe(0)
    await wiped
    expect(app.database()).toBeUndefined()
  })

  it('keeps a write held for an app update, without another try', async () => {
    await startQueued(UPDATE_REQUIRED)
    await expect.poll(() => count('mutate')).toBe(1)

    expect(await app.background('a', 500)).toBe(1)
    expect(count('mutate')).toBe(1)
    expect(await queuedWrites(app.database()!)).toBe(1)
  })
})

describe('refused', () => {
  it('is told of a refused write, with the database that holds its answer', async () => {
    store('a')
    replies.mutate = { body: { message: 'gone' }, status: 403 }
    create()
    const db = app.start('a')
    const id = await queue()

    await expect.poll(() => refused.mock.calls.length).toBe(1)
    const [told, intent, outcome] = refused.mock.calls[0]!
    expect(told).toBe(db)
    expect(intent).toMatchObject({ id, name: 'favorites.set' })
    expect(outcome).toMatchObject({ message: 'gone', status: 'refused' })
  })
})

describe('remind', () => {
  it('is told the changes queued when the app leaves the foreground, read marks left out', async () => {
    await startQueued('network')
    await queue()
    await queue('notifications.markRead')

    appState(false)

    await expect.poll(() => remind.mock.calls).toEqual([[2]])
  })

  it('is told 0 once an upload leaves nothing queued, and nothing while an upload fails', async () => {
    await startQueued('network')
    await expect.poll(() => count('mutate')).toBeGreaterThan(1)
    expect(remind).not.toHaveBeenCalled()

    replies.mutate = { body: { data: null }, status: 200 }

    await expect.poll(() => remind.mock.calls).toEqual([[0]])
  })

  it('is not told of changes counted while the device was being cleared', async () => {
    await startQueued('network')

    appState(false)
    await app.wipe()
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(remind.mock.calls).toEqual([[0]])
  })

  it('is told 0 when the device is cleared with changes still queued', async () => {
    await startQueued('network')

    await app.wipe()

    expect(remind.mock.calls).toEqual([[0]])
  })
})

const REFUSED: Answer = { body: { error_code: 'refresh_token_not_found', msg: 'gone' }, status: 400 }

describe('sessionEnded', () => {
  it('signs out a session whose renewal is refused for good, and says that it ended by itself', async () => {
    store('a')
    replies.renew = REFUSED
    create()
    app.start('a')

    expect(await app.sessionEnded()).toBe(true)
    await expect.poll(() => signedOut.mock.calls).toEqual([[true]])
    expect(held.size).toBe(0)
    expect(files()).toEqual([])
  })

  it.each<[string, Reply]>([
    ['goes through', { body: session('a', 't2'), status: 200 }],
    ['is not answered in time', 'hang'],
    ['fails on the network', 'network'],
  ])('keeps a session whose renewal %s', async (_, renew) => {
    store('a')
    replies.renew = renew
    create()
    app.start('a')

    expect(await app.sessionEnded()).toBe(false)
    expect(count('renew')).toBeGreaterThan(0)
    expect(held.has(STORAGE_KEY)).toBe(true)
    expect(signedOut).not.toHaveBeenCalled()
  })

  it('answers true for an expired session whose own renewal is refused, which starts the wipe by itself', async () => {
    store('a')
    replies.renew = REFUSED
    create()
    app.start('a')
    store('a', 't', -HOUR_S)

    expect(await app.sessionEnded()).toBe(true)
    await expect.poll(() => signedOut.mock.calls).toEqual([[true]])
  })

  it('answers false within its limit for an expired session whose renewal keeps failing', async () => {
    store('a', 't', -HOUR_S)
    create()
    app.start('a')

    const asked = Date.now()
    expect(await app.sessionEnded()).toBe(false)
    expect(Date.now() - asked).toBeLessThan(2000)
    expect(held.has(STORAGE_KEY)).toBe(true)
    // The client retries a renewal for 30 s by the clock: let it end, so the stop is not held.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.now() + HOUR_S * 1000)
    await app.stop()
  })

  it('answers true while a wipe that took the account is still running', async () => {
    store('a')
    create()
    app.start('a')
    const wiping = app.wipe()

    expect(await app.sessionEnded()).toBe(true)
    await wiping
  })

  it('answers false with no account open, and asks nothing', async () => {
    create()
    expect(await app.sessionEnded()).toBe(false)
    expect(count('renew')).toBe(0)
  })
})

describe('wipe', () => {
  const cleared = async () => {
    // `true`: the session of an open account ended without the person asking.
    await expect.poll(() => signedOut.mock.calls).toEqual([[true]])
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
    await expect.poll(() => fetched.mock.calls.length).toBe(1)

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

  it('removes a database file and images left behind when no session is stored', async () => {
    writeFileSync(join(dir, 'a.sqlite'), '')
    create()

    await app.wipe()

    expect(files()).toEqual([])
    expect(signedOut.mock.calls).toEqual([[false]])
    expect(clearImages).toHaveBeenCalledTimes(1)
  })

  it('clears the images once the screens have left and before sign-in shows', async () => {
    store('a')
    const order: string[] = []
    leave = () => void order.push('left')
    clearImages.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
      order.push('images')
    })
    signedOut.mockImplementation(() => void order.push('signedOut'))
    create()
    app.start('a')

    await app.wipe()

    expect(order).toEqual(['left', 'images', 'signedOut'])
  })

  it('clears the rest of the device when the images cannot be cleared', async () => {
    store('a')
    clearImages.mockRejectedValue(new Error('busy'))
    create()
    app.start('a')

    await app.wipe()

    expect(files()).toEqual([])
    expect(held.size).toBe(0)
    expect(signedOut).toHaveBeenCalledTimes(1)
  })
})

describe('signOut', () => {
  it('sends a queued write, then signs out locally and clears the device', async () => {
    await startQueued('network')
    replies.mutate = { body: { data: null }, status: 200 }

    expect(await app.signOut()).toBe('signedOut')

    expect(calls.indexOf('mutate')).toBeGreaterThan(-1)
    expect(calls.lastIndexOf('mutate')).toBeLessThan(calls.indexOf('logout'))
    expect(logoutUrl).toContain('scope=local')
    expect(files()).toEqual([])
    expect(held.size).toBe(0)
    expect(signedOut.mock.calls).toEqual([[false]])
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
    await startQueued('network')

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
  })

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
  })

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
  })
})

describe('the next person signs in after a sign-out', () => {
  const signIn = (auth: ReturnType<typeof create>) => auth.signInWithPassword({ email: 'b@example.com', password: 'p' })
  /** Account `a` signed out, and the device cleared. */
  const signedOutOfA = async () => {
    store('a')
    const auth = create()
    app.start('a')
    await app.signOut()
    expect(signedOut).toHaveBeenCalledTimes(1)
    return auth
  }

  it('keeps their session and database when a renewal from before the sign-out is refused meanwhile', async () => {
    let refuse = () => {}
    replies.renew = new Promise((resolve) => (refuse = () => resolve(REFUSED)))
    store('a')
    const auth = create()
    app.start('a')
    expect(await app.sessionEnded()).toBe(false)
    await app.signOut()

    // Clearing takes a moment on a phone: the sign-in falls into it.
    clearImages.mockImplementation(() => new Promise((resolve) => setTimeout(resolve, 300)))
    const opened = vi.fn()
    auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') void signIn(auth).then(() => app.start('b').waitForReady().then(opened))
    })
    refuse()
    await expect.poll(() => opened.mock.calls.length).toBe(1)
    await new Promise((resolve) => setTimeout(resolve, 600))

    expect(held.get(STORAGE_KEY) ?? 'nothing').toContain('token-b')
    expect(files()).toContain('b.sqlite')
    expect(signedOut).toHaveBeenCalledTimes(1)
  })

  it('clears the device when their session is refused for good', async () => {
    await signedOutOfA()
    store('b')
    app.start('b')
    replies.renew = REFUSED

    expect(await app.sessionEnded()).toBe(true)
    await expect.poll(() => signedOut.mock.calls).toEqual([[false], [true]])
    expect(files()).toEqual([])
  })

  it('clears the device when their database opened while the last account was still being cleared', async () => {
    store('a')
    create()
    app.start('a')
    const wiping = app.wipe()
    app.start('b')
    await wiping
    store('b')
    replies.renew = REFUSED

    expect(await app.sessionEnded()).toBe(true)
    await expect.poll(() => signedOut.mock.calls.length).toBe(2)
  })

  it.each<[string, (auth: ReturnType<typeof create>) => Promise<{ error: unknown }>]>([
    ['with a password', signIn],
    [
      'with a session whose token has expired',
      (auth) => {
        replies.renew = { body: session('b', 'token-b'), status: 200 }
        const claims = Buffer.from(JSON.stringify({ exp: 1 })).toString('base64url')
        return auth.setSession({ access_token: `e30.${claims}.c2ln`, refresh_token: 'r' })
      },
    ],
  ])('clears the device when their session, started %s, ends before their database opens', async (_, begin) => {
    const auth = await signedOutOfA()
    expect((await begin(auth)).error).toBeNull()
    expect(held.has(STORAGE_KEY)).toBe(true)
    await auth.signOut({ scope: 'local' })

    await expect.poll(() => signedOut.mock.calls.length).toBe(2)
  })
})

describe('readers', () => {
  const LOG_ERROR = 50

  /** A live query as a screen's hook holds one: it lets go some time after it is unsubscribed, never at once. */
  const read = async () => {
    const db = app.start('a')
    // A row, so that the clear changes the table under a collection that still runs.
    await db.execute("insert into content_reports (id, note) values ('r', 'x')")
    const table = app.collections()!.content_reports
    const live = createLiveQueryCollection({ gcTime: 1, query: (q) => q.from({ report: table }), startSync: true })
    const subscription = live.subscribeChanges(() => {})
    await live.preload()
    expect(live.size).toBe(1)
    const logged = vi.spyOn(db.logger, 'log')
    const printed = vi.spyOn(console, 'error').mockImplementation(() => {})
    return {
      errors: () => [
        ...logged.mock.calls.filter(([entry]) => entry.level >= LOG_ERROR).map(([entry]) => entry.message),
        ...printed.mock.calls.map(String),
      ],
      subscription,
      table,
    }
  }

  it.each([
    ['a sign-out', () => app.signOut({ discard: true })],
    ['a session ended elsewhere', () => app.wipe()],
  ])('closes the database after its readers and collections on %s', async (_, close) => {
    store('a')
    create()
    const { errors, subscription, table } = await read()
    const disconnect = vi.spyOn(app.database()!, 'disconnect')
    let atLeave: undefined | { disconnected: number; stored: number }
    leave = () => {
      atLeave = { disconnected: disconnect.mock.calls.length, stored: held.size }
      subscription.unsubscribe()
    }

    await close()
    // Longer than the collection's first retry of a failed release.
    await new Promise((resolve) => setTimeout(resolve, 1200))

    expect(errors()).toEqual([])
    // The screens stay up through the disconnect, and no session is left to start from if the clear is cut short.
    expect(atLeave).toEqual({ disconnected: 1, stored: 0 })
    expect(table.status).toBe('cleaned-up')
    expect(files()).toEqual([])
  })

  it('clears the device all the same when a reader stays', async () => {
    store('a')
    create()
    await read()

    await app.signOut({ discard: true })

    expect({ files: files(), signInShown: signedOut.mock.calls.length, stored: held.size }).toEqual({
      files: [],
      signInShown: 1,
      stored: 0,
    })
  })
})
