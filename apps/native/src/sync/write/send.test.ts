import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSend } from './send'
import { hung } from './send.fixture'

type Call = { body: string; headers: Record<string, string>; url: string }

/** A server answering each request with the next status; `hang` never answers until aborted. */
const server = (...statuses: ('hang' | 'network' | number)[]) => {
  const calls: Call[] = []
  const fetch = async (url: string, init: { body: string; headers: Record<string, string>; signal: AbortSignal }) => {
    calls.push({ body: init.body, headers: init.headers, url })
    const status = statuses.shift() ?? 200
    if (status === 'network') throw new TypeError('Network request failed')
    if (status === 'hang') return hung(init.signal)
    return new Response(JSON.stringify({ data: status }), { status })
  }
  return { calls, fetch: fetch as unknown as typeof globalThis.fetch }
}

const sender = (fetch: typeof globalThis.fetch, stored: undefined | { token: string; userId: string }) => {
  const state = { checked: [] as (string | undefined)[], stored }
  const send = createSend({
    account: 'a',
    apiOrigin: 'https://api.example',
    check: async (refused) => {
      state.checked.push(refused)
      if (state.stored?.token === refused) state.stored = { ...state.stored, token: 'renewed' }
    },
    fetch,
    language: () => 'de',
    readSession: async () => state.stored,
    version: '1.2.3',
  })
  return { send, state }
}

afterEach(() => vi.useRealTimers())

describe('send', () => {
  it('posts the body with the token, the build version and the language', async () => {
    const { calls, fetch } = server(200)
    const { send } = sender(fetch, { token: 't', userId: 'a' })

    const answer = await send('{"id":"1"}')

    expect(calls).toEqual([
      {
        body: '{"id":"1"}',
        headers: {
          'accept-language': 'de',
          authorization: 'Bearer t',
          'content-type': 'application/json',
          'x-app-version': '1.2.3',
        },
        url: 'https://api.example/api/sync/mutate',
      },
    ])
    expect(answer).toMatchObject({ json: { data: 200 }, ok: true, status: 200 })
  })

  it('renews a refused token once and sends again with the new one', async () => {
    const { calls, fetch } = server(401, 200)
    const { send, state } = sender(fetch, { token: 't', userId: 'a' })

    expect((await send('{}'))?.status).toBe(200)
    expect(state.checked).toEqual(['t'])
    expect(calls.map((call) => call.headers.authorization)).toEqual(['Bearer t', 'Bearer renewed'])
  })

  it('returns a second refusal without another renewal', async () => {
    const { calls, fetch } = server(401, 401, 200)
    const { send, state } = sender(fetch, { token: 't', userId: 'a' })

    expect((await send('{}'))?.status).toBe(401)
    expect(state.checked).toEqual(['t'])
    expect(calls.length).toBe(2)
  })

  it('answers nothing on a network error', async () => {
    const { fetch } = server('network')

    expect(await sender(fetch, { token: 't', userId: 'a' }).send('{}')).toBeUndefined()
  })

  it('gives up on a request that hangs for 15 seconds', async () => {
    vi.useFakeTimers()
    const { fetch } = server('hang')
    const answer = sender(fetch, { token: 't', userId: 'a' }).send('{}')
    const settled = vi.fn()
    void answer.then(settled)

    await vi.advanceTimersByTimeAsync(14_999)
    expect(settled).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)

    expect(await answer).toBeUndefined()
  })

  it('posts nothing while another account, or none, is stored', async () => {
    const { calls, fetch } = server(200, 200)

    expect(await sender(fetch, { token: 't', userId: 'b' }).send('{}')).toBeUndefined()
    expect(await sender(fetch, undefined).send('{}')).toBeUndefined()
    expect(calls).toEqual([])
  })

  it('posts nothing after a renewal that left another account stored', async () => {
    const { calls, fetch } = server(401, 200)
    let stored = { token: 't', userId: 'a' }
    const send = createSend({
      account: 'a',
      apiOrigin: 'https://api.example',
      check: async () => void (stored = { token: 'theirs', userId: 'b' }),
      fetch,
      language: () => 'de',
      readSession: async () => stored,
      version: '1.2.3',
    })

    expect((await send('{}'))?.status).toBe(401)
    expect(calls.length).toBe(1)
  })

  it('answers nothing while the session cannot be read', async () => {
    const { calls, fetch } = server(200)
    const send = createSend({
      account: 'a',
      apiOrigin: 'https://api.example',
      check: async () => {},
      fetch,
      language: () => 'de',
      readSession: () => Promise.reject(new Error('locked')),
      version: '1.2.3',
    })

    expect(await send('{}')).toBeUndefined()
    expect(calls).toEqual([])
  })
})
