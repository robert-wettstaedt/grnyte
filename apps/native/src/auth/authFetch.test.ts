import { afterEach, describe, expect, it, vi } from 'vitest'
import { authFetch } from './authFetch'

const RENEWAL = 'https://auth.example/auth/v1/token?grant_type=refresh_token'
const SIGN_IN = 'https://auth.example/auth/v1/token?grant_type=password'
const SIGN_OUT = 'https://auth.example/auth/v1/logout?scope=local'

const answering = (status: number, body: unknown = {}) =>
  authFetch((async () => new Response(JSON.stringify(body), { status })) as typeof fetch)

afterEach(() => vi.useRealTimers())

describe('authFetch', () => {
  it.each([429, 500, 400, 403])(
    'hands a renewal answered %i with no definitive refusal on as retryable',
    async (status) => {
      const response = await answering(status, { error_code: 'over_request_rate_limit' })(RENEWAL, { method: 'POST' })

      expect(response.status).toBe(503)
    },
  )

  it.each([
    ['error_code', { error_code: 'refresh_token_not_found' }],
    ['code', { code: 'session_not_found' }],
  ])('leaves a definitive refusal of a renewal as it is (%s)', async (_, body) => {
    const response = await answering(400, body)(RENEWAL, { method: 'POST' })

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual(body)
  })

  it('leaves a renewed token as it is', async () => {
    const response = await answering(200, { access_token: 'new' })(RENEWAL, { method: 'POST' })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ access_token: 'new' })
  })

  it('leaves every other call as it is, a rate-limited sign-in included', async () => {
    expect((await answering(429)(SIGN_IN, { method: 'POST' })).status).toBe(429)
    expect((await answering(500)(SIGN_OUT, { method: 'POST' })).status).toBe(500)
  })

  it('lets a network failure through as thrown', async () => {
    const failing = authFetch(() => Promise.reject(new TypeError('Network request failed')))

    await expect(failing(RENEWAL, { method: 'POST' })).rejects.toThrow('Network request failed')
  })

  it('aborts a sign-out that hangs for 5 seconds, and any other call after 15', async () => {
    vi.useFakeTimers()
    const signals: AbortSignal[] = []
    const hanging = authFetch(((_: string, init: RequestInit) => {
      signals.push(init.signal!)
      return new Promise(() => {})
    }) as unknown as typeof fetch)
    void hanging(SIGN_OUT, { method: 'POST' })
    void hanging(SIGN_IN, { method: 'POST' })

    await vi.advanceTimersByTimeAsync(4_999)
    expect(signals[0]?.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)

    expect(signals[0]?.aborted).toBe(true)
    expect(signals[1]?.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(signals[1]?.aborted).toBe(true)
  })
})
