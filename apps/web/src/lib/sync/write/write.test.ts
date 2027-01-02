import { authClient } from '@grnyte/shared/app/authClient.harness'
import { checkSession } from '@grnyte/shared/app/checkSession'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mutators } from '../zero/mutators'
import { deliver, forgetUnanswered, setWriteToken, write } from './write'

let online = true
vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline: () => online }))
// Kit's client runtime, which a unit test has no page for.
vi.mock('../read/read.remote', () => ({ readQuery: vi.fn() }))
const db = { file: 'account' }
const queue = vi.hoisted(() => ({
  answerOf: vi.fn(),
  deviceRefs: vi.fn(),
  editedWords: vi.fn(),
  enqueue: vi.fn(),
  settleShown: vi.fn(),
}))
vi.mock('@grnyte/shared/queue/queue', () => queue)
/** The device's catch-up after an applied write: done at once, or held until the test lets it finish. */
const sync = vi.hoisted(() => ({ calls: 0, finish: () => {}, held: false }))
vi.mock('$lib/sync/powersync/db/db.svelte', () => ({
  catchUp: () => {
    sync.calls++
    return sync.held ? new Promise<void>((resolve) => (sync.finish = resolve)) : Promise.resolve()
  },
  getPowerSync: () => db,
  noteQueued: async () => {},
}))
vi.mock('@grnyte/shared/queue/queueable', async (original) => ({
  ...(await original<object>()),
  sharedQueueable: {
    ...(await original<{ sharedQueueable: object }>()).sharedQueueable,
    'ascents.create': { name: 'ascent entry' },
    'reactions.deleteComment': { name: 'delete entry' },
  },
}))
const { sharedQueueable: queueable } = await import('@grnyte/shared/queue/queueable')
const { restoreArea } = await import('$lib/entities/guidebook/area/write/writes')
const { restoreBlock } = await import('$lib/entities/guidebook/block/write/writes')
const { restoreRoute } = await import('$lib/entities/guidebook/route/write/writes')

type Sent = { body: { args: unknown; id: string; name: string }; init: RequestInit; url: string }
let sent: Sent[] = []
/** What the server does with each request, in order; the last one repeats. */
let answers: (() => Promise<Response>)[] = []

const reply =
  (status: number, body: unknown = {}) =>
  async () =>
    Response.json(body, { status })
const unreachable = async () => Promise.reject(new TypeError('Failed to fetch'))
const token = vi.fn<() => Promise<undefined | { token: string; userId: string }>>()

const general = JSON.stringify({ message: 'error_server_title' })
const offline = {
  body: { field: undefined, message: JSON.stringify({ message: 'error_offline_title' }) },
  offline: true,
}
/** Only the app server failed. No offline flag either: it hides a form until the device's state changes. */
const unreached = { body: { field: undefined, message: general } }
const photo = { fileId: 'f7', visibility: 'public' as const }
const save = () => write(mutators.files.setVisibility(photo))

beforeEach(() => {
  vi.useFakeTimers()
  Object.assign(sync, { calls: 0, held: false })
  sent = []
  answers = [reply(200, { data: null })]
  token.mockReset().mockResolvedValue({ token: 'token-a', userId: 'user-a' })
  setWriteToken(token, 'user-a', async () => 'unreadable')
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    sent.push({ body: JSON.parse(String(init.body)), init, url })
    return (answers.length > 1 ? answers.shift()! : answers[0])()
  })
})

afterEach(() => {
  online = true
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('a write', () => {
  it('reports an applied write only once the device holds its result', async () => {
    sync.held = true
    let done = false
    void save().then(() => (done = true))

    await vi.advanceTimersByTimeAsync(0)
    expect(sync.calls).toBe(1)
    expect(done).toBe(false)
    sync.finish()
    await vi.advanceTimersByTimeAsync(0)
    expect(done).toBe(true)
  })

  it('reports a refusal or a failed send at once, without waiting on the device', async () => {
    sync.held = true
    answers = [reply(400, { message: 'routes_notFound' })]
    await expect(save()).rejects.toBeDefined()
    answers = [unreachable]
    const failed = expect(save()).rejects.toBeDefined()
    await vi.runAllTimersAsync()
    await failed

    expect(sync.calls).toBe(0)
  })

  it('is one request naming the mutator, its arguments and an id, with the token and no cookies', async () => {
    await save()

    expect(sent).toHaveLength(1)
    expect(sent[0].url).toBe('/api/sync/mutate')
    expect(sent[0].init).toMatchObject({ credentials: 'omit', method: 'POST' })
    expect(new Headers(sent[0].init.headers).get('authorization')).toBe('Bearer token-a')
    expect(sent[0].body).toEqual({ args: photo, id: expect.stringMatching(/^.{16,64}$/), name: 'files.setVisibility' })
  })

  it('answers the server data and the destination, named or computed from the data', async () => {
    answers = [reply(200, { data: { id: 7 } })]

    expect(await write(mutators.files.setVisibility(photo), { redirectTo: '/x' })).toEqual({
      data: { id: 7 },
      redirectTo: '/x',
    })
    expect(
      await write<{ id: number }>(mutators.files.setVisibility(photo), { redirectTo: ({ id }) => `/areas/${id}` }),
    ).toEqual({ data: { id: 7 }, redirectTo: '/areas/7' })
  })

  it('carries a new id each time', async () => {
    await save()
    await save()

    expect(sent[0].body.id).not.toBe(sent[1].body.id)
  })

  it('still carries an id where crypto.randomUUID is missing', async () => {
    const getRandomValues = crypto.getRandomValues.bind(crypto)
    vi.stubGlobal('crypto', { getRandomValues })
    await save()

    expect(sent[0].body.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it("sends nothing with another account's token", async () => {
    token.mockResolvedValue({ token: 'token-b', userId: 'user-b' })

    await expect(save()).rejects.toEqual({ body: { field: undefined, message: general } })
    expect(sent).toHaveLength(0)
  })
})

describe('a write that cannot be made', () => {
  it('is refused before it is sent while offline', async () => {
    online = false

    await expect(save()).rejects.toEqual(offline)
    expect(sent).toHaveLength(0)
  })

  it('throws our message and its field', async () => {
    const message = JSON.stringify({ message: 'routes_nameExists' })
    answers = [reply(400, { field: 'name', message })]

    await expect(save()).rejects.toEqual({ body: { field: 'name', message } })
    expect(sent).toHaveLength(1)
  })

  it('throws who changed each conflicting field', async () => {
    const message = JSON.stringify({ message: 'queued_fieldChanged' })
    const conflicts = [{ at: '2026-12-01T10:00:00.000Z', by: null, field: 'name' }]
    answers = [reply(409, { conflicts, field: 'name', message })]

    await expect(save()).rejects.toEqual({ body: { conflicts, field: 'name', message } })
  })

  it('throws the general message for text we did not write', async () => {
    answers = [reply(409, { message: 'Error: 409' })]

    await expect(save()).rejects.toEqual({ body: { field: undefined, message: general } })
  })

  it('throws the general message for an answer that is not JSON', async () => {
    answers = [async () => new Response('Too Many Requests', { status: 429 })]

    await expect(save()).rejects.toEqual({ body: { field: undefined, message: general } })
  })
})

describe('a send that fails', () => {
  it.each([
    ['on the network', unreachable],
    ['on the server', reply(503)],
  ])('%s goes again after 0.3 s and 1 s under the same id', async (_, failure) => {
    answers = [failure, failure, reply(200, { data: { id: 7 } })]
    const result = write(mutators.files.setVisibility(photo))
    await vi.advanceTimersByTimeAsync(299)
    expect(sent).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(sent).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(999)
    expect(sent).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(1)

    expect(await result).toEqual({ data: { id: 7 }, redirectTo: undefined })
    expect(new Set(sent.map(({ body }) => body.id)).size).toBe(1)
  })

  it('while the token cannot be read ends as a failure, and sends nothing', async () => {
    token.mockRejectedValue(new Error('Failed to fetch'))
    const result = expect(save()).rejects.toEqual(unreached)
    await vi.advanceTimersByTimeAsync(5000)
    await result

    expect(token).toHaveBeenCalledTimes(3)
    expect(sent).toHaveLength(0)
  })

  it('for want of an answer goes again as well', async () => {
    const timedOut = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(timedOut.signal)
    answers = [
      () => new Promise((_, reject) => timedOut.signal.addEventListener('abort', () => reject(new DOMException('')))),
      reply(200, { data: { id: 7 } }),
    ]
    const result = write(mutators.files.setVisibility(photo))
    await vi.advanceTimersByTimeAsync(0)
    expect(sent[0].init.signal).toBe(timedOut.signal)
    timedOut.abort()
    await vi.advanceTimersByTimeAsync(300)

    expect(await result).toMatchObject({ data: { id: 7 } })
    vi.restoreAllMocks()
  })

  it('and leaves the device offline says so', async () => {
    answers = [
      async () => {
        online = false
        throw new TypeError('Failed to fetch')
      },
    ]
    const result = expect(save()).rejects.toEqual(offline)
    await vi.advanceTimersByTimeAsync(5000)
    await result
  })

  it('on the server three times is reported with its status to the queue, and as a general failure to a write', async () => {
    answers = [reply(500)]
    const delivered = deliver(JSON.stringify({ args: photo, id: 'w1', name: 'files.setVisibility' }))
    await vi.advanceTimersByTimeAsync(5000)
    expect((await delivered)?.status).toBe(500)

    const written = expect(save()).rejects.toEqual(unreached)
    await vi.advanceTimersByTimeAsync(5000)
    await written
    // Still unanswered, so the same write made again keeps its id.
    const again = save().catch(() => {})
    await vi.advanceTimersByTimeAsync(5000)
    await again
    expect(sent[3].body.id).toBe(sent[6].body.id)
  })

  it('three times is a general failure while the device is online', async () => {
    answers = [unreachable]
    const result = expect(save()).rejects.toEqual(unreached)
    await vi.advanceTimersByTimeAsync(5000)
    await result

    expect(sent).toHaveLength(3)
  })
})

describe('a refused token', () => {
  it('is asked for again once, and the write resent under the same id', async () => {
    token
      .mockResolvedValueOnce({ token: 'stale', userId: 'user-a' })
      .mockResolvedValue({ token: 'fresh', userId: 'user-a' })
    answers = [reply(401), reply(200, { data: null })]
    await save()

    expect(sent.map(({ init }) => new Headers(init.headers).get('authorization'))).toEqual([
      'Bearer stale',
      'Bearer fresh',
    ])
    expect(sent[1].body.id).toBe(sent[0].body.id)
  })

  it('is not replaced by the token of another account', async () => {
    token
      .mockResolvedValueOnce({ token: 'stale', userId: 'user-a' })
      .mockResolvedValue({ token: 'token-b', userId: 'user-b' })
    answers = [reply(401)]

    await expect(save()).rejects.toEqual({ body: { field: undefined, message: general } })
    expect(sent).toHaveLength(1)
  })

  it('twice is a general failure, not a resend', async () => {
    answers = [reply(401)]

    await expect(save()).rejects.toEqual({ body: { field: undefined, message: general } })
    expect(sent).toHaveLength(2)
  })
})

describe('a refused token, over the stored session', () => {
  const stored = { token: 'stale', userId: 'user-a' }
  const gone = { code: 'session_not_found' }
  const signedIn = (refresh: () => unknown) => {
    const client = authClient(stored, refresh)
    const read = async () => client.state.stored ?? undefined
    setWriteToken(read, 'user-a', (refused) => checkSession(client.auth, { refused, userId: 'user-a' }))
    return client.state
  }
  const tokens = () => sent.map(({ init }) => new Headers(init.headers).get('authorization'))

  it('is renewed, and the write resent with the new one under the same id', async () => {
    const state = signedIn(() => void (state.stored = { token: 'renewed', userId: 'user-a' }))
    answers = [reply(401), reply(200, { data: { id: 7 } })]

    expect(await write(mutators.files.setVisibility(photo))).toMatchObject({ data: { id: 7 } })
    expect(tokens()).toEqual(['Bearer stale', 'Bearer renewed'])
    expect(sent[1].body.id).toBe(sent[0].body.id)
  })

  it('refused again is a failure, with one refresh in all', async () => {
    const state = signedIn(() => void (state.stored = { token: 'renewed', userId: 'user-a' }))
    answers = [reply(401)]

    await expect(save()).rejects.toEqual(unreached)
    expect([sent.length, state.refreshes]).toEqual([2, 1])
  })

  it('whose session is gone sends nothing more and is signed out', async () => {
    const state = signedIn(() => gone)
    answers = [reply(401), reply(200, { data: null })]

    await expect(save()).rejects.toEqual(unreached)
    expect([sent.length, state.stored]).toEqual([1, null])
  })

  it('stays signed in while the authentication service is down, and the write fails', async () => {
    const state = signedIn(() => ({ status: 500 }))
    answers = [reply(401)]

    await expect(save()).rejects.toEqual(unreached)
    expect(state.stored).toEqual(stored)
  })
})

describe('the same write made again after a failure', () => {
  const unsave = () => write(mutators.files.setVisibility({ ...photo, visibility: 'private' }))
  /** Three sends with no answer, so the client reports a failure. */
  const unanswered = async (made: () => Promise<unknown>) => {
    answers = [unreachable]
    const result = expect(made()).rejects.toEqual(unreached)
    await vi.advanceTimersByTimeAsync(5000)
    await result
    answers = [reply(200, { data: null })]
  }
  const ids = () => sent.map(({ body }) => body.id)

  it('goes out under the failed write id, so a committed write is not applied twice', async () => {
    await unanswered(save)
    await save()

    expect(ids()).toHaveLength(4)
    expect(new Set(ids()).size).toBe(1)
  })

  it('gets a new id when another write began while it was still being resent', async () => {
    answers = [unreachable]
    const saving = expect(save()).rejects.toEqual(unreached)
    await vi.advanceTimersByTimeAsync(0)
    answers = [reply(200, { data: null })]
    await unsave()
    answers = [unreachable]
    await vi.advanceTimersByTimeAsync(5000)
    await saving
    answers = [reply(200, { data: null })]
    await save()

    const saves = sent.filter(({ body }) => (body.args as typeof photo).visibility === 'public')
    expect(saves.at(-1)!.body.id).not.toBe(saves[0].body.id)
  })

  it('gets a new id once a resend of it was answered', async () => {
    await unanswered(save)
    await save()
    await save()

    expect(ids()[4]).not.toBe(ids()[0])
  })

  it('gets a new id once a resend of it was refused', async () => {
    await unanswered(save)
    answers = [reply(403, { message: general })]
    await expect(save()).rejects.toBeTruthy()
    answers = [reply(200, { data: null })]
    await save()

    expect(ids()[4]).not.toBe(ids()[0])
  })

  it('gets a new id with other arguments', async () => {
    await unanswered(save)
    await unsave()

    expect(ids()[3]).not.toBe(ids()[0])
  })

  it('gets a new id when another write came in between', async () => {
    await unanswered(save)
    await unsave()
    await save()

    expect(ids()[4]).not.toBe(ids()[0])
  })

  it('never shares an id between two copies in flight at once', async () => {
    await Promise.all([save(), save()])

    expect(ids()[1]).not.toBe(ids()[0])
  })

  it('keeps its id through a refusal while offline', async () => {
    await unanswered(save)
    online = false
    await expect(save()).rejects.toEqual(offline)
    online = true
    await save()

    expect(ids()[3]).toBe(ids()[0])
  })

  it("does not keep the id of a write refused for another account's token", async () => {
    await unanswered(save)
    token.mockResolvedValueOnce({ token: 'token-b', userId: 'user-b' })
    await expect(save()).rejects.toBeTruthy()
    await save()

    expect(ids()[3]).not.toBe(ids()[0])
  })

  it('gives the waiting id to one of two copies in flight at once, never to both', async () => {
    await unanswered(save)
    await Promise.all([save(), save()])

    expect(ids()[3]).toBe(ids()[0])
    expect(ids()[4]).not.toBe(ids()[3])
  })

  it('gets a new id a minute after the failure', async () => {
    await unanswered(save)
    await vi.advanceTimersByTimeAsync(60_000)
    await save()

    expect(ids()[3]).not.toBe(ids()[0])
  })

  it('gets a new id once the row may have changed elsewhere', async () => {
    await unanswered(save)
    forgetUnanswered()
    await save()

    expect(ids()[3]).not.toBe(ids()[0])
  })

  it('gets a new id when the row changed elsewhere while the failed write was still being resent', async () => {
    answers = [unreachable]
    const saving = expect(save()).rejects.toEqual(unreached)
    await vi.advanceTimersByTimeAsync(0)
    forgetUnanswered()
    await vi.advanceTimersByTimeAsync(5000)
    await saving
    answers = [reply(200, { data: null })]
    await save()

    expect(ids()[3]).not.toBe(ids()[0])
  })
})

describe('a write that joins the queue', () => {
  const ascent = { dateTime: '2026-10-01', routeId: '5', type: 'flash' as const, uuid: crypto.randomUUID() }
  const log = (opts?: { direct?: boolean }) => write(mutators.ascents.create(ascent), opts)

  beforeEach(() => {
    queue.enqueue.mockReset().mockResolvedValue('w1')
    queue.answerOf.mockReset().mockResolvedValue(undefined)
    queue.settleShown.mockReset()
  })

  it('is queued without a request while offline', async () => {
    online = false

    expect(await log()).toEqual({ queued: true, writeId: 'w1' })
    expect(queue.enqueue).toHaveBeenCalledWith(db, 'ascents.create', queueable['ascents.create'], ascent, 'user-a')
    expect(queue.answerOf).not.toHaveBeenCalled()
    expect(sent).toHaveLength(0)
  })

  it.each([
    [
      'areas.create',
      () => mutators.areas.create({ name: 'Wolfsschlucht', parentFk: '2', regionFk: '1', uuid: ascent.uuid }),
    ],
    [
      'areas.update',
      () => mutators.areas.update({ description: '', id: '5', name: 'Wolfsschlucht', regionFk: '1', was: {} }),
    ],
    ['areas.delete', () => mutators.areas.delete({ id: ascent.uuid })],
    ['areas.restore', () => mutators.areas.restore({ areaId: ascent.uuid, mode: 'soft' })],
    ['blocks.delete', () => mutators.blocks.delete({ id: ascent.uuid })],
    ['blocks.restore', () => mutators.blocks.restore({ blockId: ascent.uuid, mode: 'soft' })],
    ['ascents.delete', () => mutators.ascents.delete({ id: ascent.uuid })],
    ['favorites.set', () => mutators.favorites.set({ entityId: 7, entityType: 'route', saved: true, userId: 1 })],
    ['routes.delete', () => mutators.routes.delete({ id: ascent.uuid })],
    ['routes.restore', () => mutators.routes.restore({ mode: 'soft', routeId: ascent.uuid })],
    [
      'ascents.update',
      () => mutators.ascents.update({ dateTime: '2026-10-01', id: '9', routeId: '4', type: 'flash', was: {} }),
    ],
    ['blocks.setGeolocation', () => mutators.blocks.setGeolocation({ id: 7, lat: 49.1, long: 11.5, was: null })],
    ['blocks.update', () => mutators.blocks.update({ areaId: '2', id: '7', name: 'Ufo', was: {} })],
    ['routes.update', () => mutators.routes.update({ blockId: '3', id: '4', name: 'Karma', was: {} })],
    ['topos.saveLines', () => mutators.topos.saveLines({ changes: [], topoId: 9 })],
    ['routes.move', () => mutators.routes.move({ blockId: 3, routeIds: [4], topoLines: '0-x', was: { 4: 2 } })],
    ['blocks.reorder', () => mutators.blocks.reorder({ areaId: 3, orderedIds: [4], was: 'x' })],
    ['topos.reorder', () => mutators.topos.reorder({ blockId: 3, orderedIds: [4], was: 'x' })],
  ] as const)('queues %s while offline', async (name, call) => {
    online = false

    expect(await write(call())).toEqual({ queued: true, writeId: 'w1' })
    expect(queue.enqueue).toHaveBeenCalledWith(db, name, queueable[name], expect.anything(), 'user-a')
  })

  it('keeps a fixed destination while queued, never one built from the answer', async () => {
    online = false

    expect(await write(mutators.ascents.create(ascent), { redirectTo: '/routes/5' })).toEqual({
      queued: true,
      redirectTo: '/routes/5',
      writeId: 'w1',
    })
    expect(await write(mutators.ascents.create(ascent), { redirectTo: () => '/routes/5' })).toEqual({
      queued: true,
      writeId: 'w1',
    })
  })

  // Never uploaded, a row's restore goes out as its create, which answers `id` and not the restore's key.
  it.each([
    ['areaId', () => restoreArea({ areaId: ascent.uuid, mode: 'soft' }), `/areas/${ascent.uuid}`],
    ['blockId', () => restoreBlock({ blockId: ascent.uuid, mode: 'soft' }), `/blocks/${ascent.uuid}`],
    ['routeId', () => restoreRoute({ mode: 'soft', routeId: ascent.uuid }), `/routes/${ascent.uuid}`],
  ] as const)('opens the restored row s page, answered by %s or as its create', async (key, restore, page) => {
    for (const answer of [{ [key]: 7 }, { id: 7 }]) {
      queue.answerOf.mockResolvedValue({ data: JSON.stringify(answer), status: 'applied' })

      expect((await restore()).redirectTo).toBe(page)
    }
  })

  it('is refused offline, never queued, for a removal that must reach the server now', async () => {
    online = false
    const removal = { ground: 'harassment' as const, reason: 'Insults another member' }
    const remove = (opts?: { direct?: boolean }) =>
      write(mutators.reactions.deleteComment({ commentId: 4, removal }), opts)

    await expect(remove({ direct: true })).rejects.toEqual(offline)
    expect(queue.enqueue).not.toHaveBeenCalled()
    // The author's own delete of the same comment does queue.
    expect(await remove()).toEqual({ queued: true, writeId: 'w1' })
  })

  it('answers the server data once its answer arrives online', async () => {
    queue.answerOf.mockResolvedValue({ data: JSON.stringify({ id: 7 }), status: 'applied' })

    expect(await log()).toEqual({ data: { id: 7 }, redirectTo: undefined })
    expect(queue.answerOf).toHaveBeenCalledWith(db, 'w1', 10_000)
    expect(queue.settleShown).toHaveBeenCalledWith(db, 'w1', queueable['ascents.create'], ascent)
    // Its optimistic row is already on the device: nothing to wait for.
    expect(sync.calls).toBe(0)
  })

  it('throws a refusal that arrives in time, in our words', async () => {
    const message = JSON.stringify({ message: 'routes_notFound' })
    queue.answerOf.mockResolvedValue({ field: null, message, status: 'refused' })

    await expect(log()).rejects.toEqual({ body: { field: null, message } })
    expect(queue.settleShown).toHaveBeenCalledWith(db, 'w1', queueable['ascents.create'], ascent)
  })

  it('throws who changed each conflicting field with a queued refusal', async () => {
    const message = JSON.stringify({ message: 'queued_fieldChanged' })
    const conflicts = [{ at: null, by: 4, field: 'name' }]
    queue.answerOf.mockResolvedValue({
      conflicts: JSON.stringify(conflicts),
      field: 'name',
      message,
      status: 'refused',
    })

    await expect(log()).rejects.toEqual({ body: { conflicts, field: 'name', message } })
  })

  it('is queued when no answer arrives in time', async () => {
    expect(await log()).toEqual({ queued: true, writeId: 'w1' })
  })

  it('is refused offline when it must go direct', async () => {
    online = false

    await expect(log({ direct: true })).rejects.toEqual(offline)
    expect(queue.enqueue).not.toHaveBeenCalled()
  })
})
