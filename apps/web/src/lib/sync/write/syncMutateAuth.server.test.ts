/** Every refused caller gets 401; an account or an address over its budget 429. The device queue holds both. */
import type { RequestEvent } from '@sveltejs/kit'
import { isHttpError } from '@sveltejs/kit'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('$lib/infra/db/connection/db.server', () => ({ db: {}, PINNED_SEARCH_PATH: '' }))
const verifyAccessToken = vi.fn()
vi.mock('$lib/auth/session/verify.server', () => ({ verifyAccessToken }))
const getUserPermissions = vi.fn()
const pinnedTx = vi.fn()
vi.mock('$lib/infra/db/connection/pinned.server', () => ({ pinnedTx }))
vi.mock('$lib/infra/hooks/auth.server', async (original) => ({
  ...(await original<typeof import('$lib/infra/hooks/auth.server')>()),
  getUserPermissions,
}))

const { handleSyncMutate, WRITE_LIMIT } = await import('./syncMutate.server')
const { RATE_LIMIT, rateLimit } = await import('$lib/infra/hooks/rate-limit.server')

async function statusFor(address = '10.1.0.1'): Promise<number> {
  try {
    return (
      await handleSyncMutate(new Request('http://localhost/api/sync/mutate', { method: 'POST' }), undefined, address)
    ).status
  } catch (thrown) {
    if (isHttpError(thrown)) return thrown.status
    throw thrown
  }
}

const signedIn = (sub: string) => verifyAccessToken.mockResolvedValue({ claims: { sub }, ok: true })
const pageFrom = (ip: string) =>
  rateLimit({
    event: {
      getClientAddress: () => ip,
      request: new Request('http://localhost/settings'),
      setHeaders: () => {},
    } as unknown as RequestEvent,
    resolve: async () => new Response('OK'),
  })

beforeEach(() => {
  vi.clearAllMocks()
  getUserPermissions.mockResolvedValue({ userPermissions: [], userRegions: [] })
  pinnedTx.mockResolvedValue({ id: 1 })
})

describe('write route refusals', () => {
  it('answers 401 while the signing keys cannot be fetched, so queued writes survive', async () => {
    verifyAccessToken.mockResolvedValue({ ok: false, reason: 'unavailable' })
    expect(await statusFor()).toBe(401)
  })

  it('answers 401 for an expired and for a forged token alike', async () => {
    verifyAccessToken.mockResolvedValue({ ok: false, reason: 'expired' })
    expect(await statusFor()).toBe(401)
    verifyAccessToken.mockResolvedValue({ ok: false, reason: 'invalid' })
    expect(await statusFor()).toBe(401)
  })

  it('answers 401 for a verified token whose session has ended', async () => {
    signedIn('ended')
    pinnedTx.mockResolvedValue(undefined)
    expect(await statusFor()).toBe(401)
  })
})

describe('the per-account budget', () => {
  it('answers past its limit as rate-limited, before any database read', async () => {
    signedIn('busy')
    for (let i = 0; i < WRITE_LIMIT.max; i++) expect(await statusFor()).toBe(400)
    const reads = getUserPermissions.mock.calls.length

    expect(await statusFor()).toBe(429)
    expect(getUserPermissions.mock.calls.length).toBe(reads)
    expect(pinnedTx.mock.calls.length).toBe(reads)
  })

  it('counts each account on its own behind one address, and leaves that address its pages', async () => {
    signedIn('first')
    for (let i = 0; i < RATE_LIMIT.max + 100; i++) await statusFor('10.1.0.2')
    signedIn('second')

    expect(await statusFor('10.1.0.2')).toBe(400)
    expect((await pageFrom('10.1.0.2')).status).toBe(200)
  })

  it('counts a token that does not verify, and an ended session, against the address', async () => {
    verifyAccessToken.mockResolvedValue({ ok: false, reason: 'invalid' })
    for (let i = 0; i < RATE_LIMIT.max - 1; i++) await statusFor('10.1.0.3')
    signedIn('ended')
    pinnedTx.mockResolvedValue(undefined)
    await statusFor('10.1.0.3')

    expect((await pageFrom('10.1.0.3')).status).toBe(429)
  })

  it('answers a bad-token flood past the address budget as rate-limited', async () => {
    verifyAccessToken.mockResolvedValue({ ok: false, reason: 'invalid' })
    for (let i = 0; i < RATE_LIMIT.max; i++) expect(await statusFor('10.1.0.4')).toBe(401)

    expect(await statusFor('10.1.0.4')).toBe(429)
  })

  it('answers an expired token 401 from an address whose pages spent its budget', async () => {
    for (let i = 0; i <= RATE_LIMIT.max; i++) await pageFrom('10.1.0.5')
    verifyAccessToken.mockResolvedValue({ ok: false, reason: 'expired' })

    expect(await statusFor('10.1.0.5')).toBe(401)
  })
})
