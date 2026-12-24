import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApi } from './api'

/** A server that answers every call with `status` and `body`, and keeps what it was sent. */
const server = (status: number, body: unknown) => {
  const calls: { init: RequestInit; url: string }[] = []
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ init, url })
    if (body instanceof Error) throw body
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
  }) as typeof globalThis.fetch
  const outdated: (string | undefined)[] = []
  const app = { language: 'en' }
  const api = createApi({
    fetch,
    language: () => app.language,
    origin: 'https://grnyte.example',
    outdated: (min) => outdated.push(min),
    version: '1.2.3',
  })
  return { api, app, calls, outdated }
}

afterEach(() => vi.useRealTimers())

describe('the app API client', () => {
  it('posts JSON with the app version and answers the data', async () => {
    const { api, calls } = server(200, { ok: true })

    expect(await api('signup', { body: { email: 'a@example.com' } })).toEqual({ data: { ok: true }, ok: true })
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe('https://grnyte.example/api/app/v1/signup')
    expect(calls[0].init.method).toBe('POST')
    expect(calls[0].init.body).toBe('{"email":"a@example.com"}')
    expect(calls[0].init.headers).toEqual({
      'accept-language': 'en',
      'content-type': 'application/json',
      'x-app-version': '1.2.3',
    })
  })

  it('reads without a body, and sends a token as a Bearer', async () => {
    const { api, calls } = server(200, { parameters: {} })

    await api('challenge')
    expect(calls[0].init.method).toBe('GET')
    expect(calls[0].init.body).toBeUndefined()
    expect(calls[0].init.headers).toEqual({ 'accept-language': 'en', 'x-app-version': '1.2.3' })

    await api('profile', { body: {}, token: 'abc' })
    expect(calls[1].init.headers).toMatchObject({ authorization: 'Bearer abc' })
  })

  it("sends the app's language of the moment, so a sign-up stores it", async () => {
    const { api, app, calls } = server(200, {})

    await api('challenge')
    app.language = 'de'
    await api('profile', { body: {} })

    expect(calls.map(({ init }) => (init.headers as Record<string, string>)['accept-language'])).toEqual(['en', 'de'])
  })

  it('answers a refusal with its code, field and params', async () => {
    const error = { code: 'auth_passwordTooShort', field: 'password', params: { min: 8 } }
    const { api, outdated } = server(400, { error })

    expect(await api('signup', { body: {} })).toEqual({ ok: false, refusal: error })
    expect(outdated).toEqual([])
  })

  it('reports the minimum version of an update refusal', async () => {
    const error = { code: 'app_update_required', minVersion: '2.0.0' }
    const { api, outdated } = server(426, { error })

    expect(await api('signup', { body: {} })).toEqual({ ok: false, refusal: error })
    expect(outdated).toEqual(['2.0.0'])
  })

  it('answers offline when nothing arrives, and the generic refusal for an answer it cannot read', async () => {
    const down = server(0, new Error('network'))
    expect(await down.api('challenge')).toEqual({ ok: false, refusal: { code: 'error_offline_title' } })

    for (const [status, body] of [
      [502, '<html>'],
      [200, '<html>'],
      [500, { message: 'Internal Error' }],
    ] as const) {
      const { api } = server(status, body)
      expect(await api('challenge')).toEqual({ ok: false, refusal: { code: 'auth_unexpectedError' } })
    }
  })

  it('answers offline when the body stalls after the headers', async () => {
    vi.useFakeTimers()
    const stalling = ((_: string, init: RequestInit) =>
      Promise.resolve(
        new Response(
          new ReadableStream({
            start: (body) => init.signal?.addEventListener('abort', () => body.error(new Error('aborted'))),
          }),
        ),
      )) as typeof globalThis.fetch
    const api = createApi({
      fetch: stalling,
      language: () => 'en',
      origin: 'https://grnyte.example',
      outdated: () => {},
      version: '1.2.3',
    })

    const answer = api('challenge')
    await vi.advanceTimersByTimeAsync(15_000)

    expect(await answer).toEqual({ ok: false, refusal: { code: 'error_offline_title' } })
  })
})
