import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDirect } from './direct'
import { createSend } from './send'
import { hung } from './send.fixture'

type Reply = 'dropped' | 'hang' | 'network' | { body?: unknown; status: number }

/** The app server answering each request with the next reply, and then with a saved write. */
const setup = (...replies: Reply[]) => {
  const state = {
    bodies: [] as { args: unknown; id: string; name: string }[],
    caughtUp: 0,
    dropped: 0,
    now: 0,
    offline: false,
    outdated: [] as (string | undefined)[],
    renewed: 0,
    token: 't',
    tokens: [] as string[],
  }
  const fetch = async (_url: string, init: { body: string; headers: Record<string, string>; signal: AbortSignal }) => {
    state.bodies.push(JSON.parse(init.body) as (typeof state.bodies)[number])
    state.tokens.push(init.headers.authorization)
    const reply = replies.shift() ?? { body: { data: null }, status: 200 }
    if (reply === 'dropped') state.dropped++
    if (reply === 'network' || reply === 'dropped') throw new TypeError('Network request failed')
    if (reply === 'hang') return hung(init.signal)
    return new Response(JSON.stringify(reply.body ?? {}), { status: reply.status })
  }
  let ids = 0
  const write = createDirect({
    caughtUp: async () => void state.caughtUp++,
    dropped: () => state.dropped,
    now: () => state.now,
    offline: () => state.offline,
    outdated: (minVersion) => void state.outdated.push(minVersion),
    send: createSend({
      account: 'a',
      apiOrigin: 'https://api.example',
      check: async () => {
        state.renewed++
        state.token = 'renewed'
      },
      fetch: fetch as unknown as typeof globalThis.fetch,
      language: () => 'en',
      readSession: async () => ({ token: state.token, userId: 'a' }),
      version: '1.2.3',
    }),
    uuid: () => `id-${++ids}`,
  })
  const ids_ = () => state.bodies.map((body) => body.id)
  return { ids: ids_, state, write }
}

const PARKING = { id: 7 }

afterEach(() => void vi.useRealTimers())

describe('a write that is not queued', () => {
  it('goes once more as the same write when the app closed its connection, and not a third time', async () => {
    const { ids, write } = setup('dropped')
    expect((await write('areas.addParking', PARKING)).status).toBe('saved')
    expect(ids()).toEqual(['id-1', 'id-1'])

    const twice = setup('dropped', 'dropped')
    expect((await twice.write('areas.addParking', PARKING)).status).toBe('refused')
    expect(twice.ids()).toEqual(['id-1', 'id-1'])
  })

  it('answers the server’s data once the device has caught up', async () => {
    const { state, write } = setup({ body: { data: { id: 7 } }, status: 200 })

    expect(await write('areas.deleteParking', PARKING)).toEqual({ data: { id: 7 }, status: 'saved' })
    expect(state.bodies).toEqual([{ args: PARKING, id: 'id-1', name: 'areas.deleteParking' }])
    expect(state.caughtUp).toBe(1)
  })

  it('answers a refusal with its message, field and conflicts, without waiting for the device', async () => {
    const conflicts = [{ field: 'name', theirs: 'Other' }]
    const { state, write } = setup({ body: { conflicts, field: 'name', message: 'areas_nameExists' }, status: 409 })

    expect(await write('regions.update', { name: 'Harz' })).toEqual({
      conflicts,
      field: 'name',
      message: 'areas_nameExists',
      status: 'refused',
    })
    expect(state.caughtUp).toBe(0)
  })

  it('answers a refusal that names no field', async () => {
    const { write } = setup({ body: { field: null, message: 'areas_notFound' }, status: 404 })

    expect(await write('areas.deleteParking', PARKING)).toEqual({ message: 'areas_notFound', status: 'refused' })
  })

  it('answers offline at once and sends nothing while the device is offline', async () => {
    const { state, write } = setup()
    state.offline = true

    expect(await write('areas.deleteParking', PARKING)).toEqual({ status: 'offline' })
    expect(state.bodies).toEqual([])
  })

  it('answers a refusal without a message when no answer comes while online', async () => {
    const { write } = setup('network')

    expect(await write('areas.deleteParking', PARKING)).toEqual({ status: 'refused' })
  })

  it('answers offline when the device went offline while the write was out', async () => {
    vi.useFakeTimers()
    const { state, write } = setup('hang')
    const written = write('areas.deleteParking', PARKING)
    state.offline = true

    await vi.advanceTimersByTimeAsync(15_000)

    expect(await written).toEqual({ status: 'offline' })
  })

  it('answers a refusal without a message when the server fails', async () => {
    const { state, write } = setup({ body: { message: 'Internal Error' }, status: 500 })

    expect(await write('areas.deleteParking', PARKING)).toEqual({ status: 'refused' })
    expect(state.caughtUp).toBe(0)
  })

  it('tells that the build is too old, and answers a refusal without a message', async () => {
    const { state, write } = setup({
      body: { error: { code: 'app_update_required', minVersion: '2.0.0' } },
      status: 426,
    })

    expect(await write('areas.deleteParking', PARKING)).toEqual({ status: 'refused' })
    expect(state.outdated).toEqual(['2.0.0'])
  })

  it('renews a refused token once and sends again under the same id', async () => {
    const { ids, state, write } = setup({ status: 401 }, { body: { data: 1 }, status: 200 })

    expect(await write('areas.deleteParking', PARKING)).toEqual({ data: 1, status: 'saved' })
    expect(state.renewed).toBe(1)
    expect(state.tokens).toEqual(['Bearer t', 'Bearer renewed'])
    expect(ids()).toEqual(['id-1', 'id-1'])
  })

  it('answers a refusal without a message when the token is refused again', async () => {
    const { state, write } = setup({ body: { message: 'Error: 401' }, status: 401 }, { status: 401 })

    expect(await write('areas.deleteParking', PARKING)).toEqual({ status: 'refused' })
    expect(state.renewed).toBe(1)
  })
})

describe('the write id', () => {
  it('is kept for the same write made again after no answer', async () => {
    const { ids, write } = setup('network')

    await write('areas.addParking', PARKING)
    expect(await write('areas.addParking', PARKING)).toMatchObject({ status: 'saved' })

    expect(ids()).toEqual(['id-1', 'id-1'])
  })

  it('is kept after the server failed', async () => {
    const { ids, write } = setup({ status: 502 })

    await write('areas.addParking', PARKING)
    await write('areas.addParking', PARKING)

    expect(ids()).toEqual(['id-1', 'id-1'])
  })

  it('is kept when the send after a renewed token got no answer', async () => {
    const { ids, write } = setup({ status: 401 }, 'network')

    expect(await write('areas.addParking', PARKING)).toEqual({ status: 'refused' })
    await write('areas.addParking', PARKING)

    expect(ids()).toEqual(['id-1', 'id-1', 'id-1'])
  })

  it('is a new one for other args and for another write', async () => {
    const { ids, write } = setup('network', 'network')

    await write('areas.addParking', PARKING)
    await write('areas.addParking', { id: 8 })
    await write('areas.deleteParking', { id: 8 })

    expect(ids()).toEqual(['id-1', 'id-2', 'id-3'])
  })

  it('is a new one once the write was answered', async () => {
    const { ids, write } = setup({ body: { field: null, message: 'areas_notFound' }, status: 404 })

    await write('areas.addParking', PARKING)
    await write('areas.addParking', PARKING)

    expect(ids()).toEqual(['id-1', 'id-2'])
  })

  it('is a new one once the write made again was answered', async () => {
    const { ids, write } = setup('network')

    await write('areas.addParking', PARKING)
    await write('areas.addParking', PARKING)
    await write('areas.addParking', PARKING)

    expect(ids()).toEqual(['id-1', 'id-1', 'id-2'])
  })

  it('is a new one after a minute', async () => {
    const { ids, state, write } = setup('network', 'network')

    await write('areas.addParking', PARKING)
    state.now = 59_999
    await write('areas.addParking', PARKING)
    state.now = 59_999 + 60_000
    await write('areas.addParking', PARKING)

    expect(ids()).toEqual(['id-1', 'id-1', 'id-2'])
  })

  it('is not kept when another write began while it was out', async () => {
    vi.useFakeTimers()
    const { ids, write } = setup('hang')
    const first = write('areas.addParking', PARKING)
    await vi.advanceTimersByTimeAsync(0)
    await write('areas.deleteParking', { id: 8 })

    await vi.advanceTimersByTimeAsync(15_000)
    await first
    await write('areas.addParking', PARKING)

    expect(ids()).toEqual(['id-1', 'id-2', 'id-3'])
  })
})
