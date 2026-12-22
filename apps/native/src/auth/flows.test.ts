import { createChallenge } from 'altcha-lib'
import { deriveKey as serverDeriveKey } from 'altcha-lib/algorithms/pbkdf2'
import { pbkdf2Sync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { Answer, Api } from './api'
import { createFlows, type Session } from './flows'

const COMPOSED = 'caf\u00e9'
const DECOMPOSED = 'cafe\u0301'
const EMAIL = 'a@example.com'
const SESSION: Session = { access_token: 'access', refresh_token: 'refresh' }
const ok = <T>(data: T): Answer<T> => ({ data, ok: true })
const no = (code: string): Answer<never> => ({ ok: false, refusal: { code } })

/**
 * The flows over an app API that answers each path from `answers`, and an auth service that knows one
 * password and answers any other with `others`.
 */
const setup = ({
  answers = {},
  known = 'right',
  metadata = {},
  others = { code: 'invalid_credentials' },
  renewal = undefined as undefined | { name: string; status: number },
  stored = SESSION as null | Session,
  storeFails = false,
}: {
  answers?: Record<string, Answer<unknown>>
  known?: string
  /** The `app_metadata` of the account that signs in. */
  metadata?: Record<string, unknown>
  others?: unknown
  /** What a failed renewal leaves as the error of `getSession`. */
  renewal?: { name: string; status: number }
  stored?: null | Session
  storeFails?: boolean
} = {}) => {
  const calls: { body?: unknown; path: string; token?: string }[] = []
  const tried: string[] = []
  const held: Session[] = []
  const store = { ended: 0, fails: storeFails }
  const api = (async (path: string, options: { body?: unknown; token?: string } = {}) => {
    calls.push({ path, ...options })
    if (path === 'challenge' && answers.challenge == null) {
      return ok(await createChallenge({ algorithm: 'PBKDF2/SHA-256', cost: 2, counter: 3, deriveKey: serverDeriveKey }))
    }
    return answers[path] ?? no('not_found')
  }) as Api
  const flows = createFlows({
    api,
    auth: {
      getSession: async () => ({ data: { session: stored }, error: renewal }),
      setSession: async (session) => {
        if (!store.fails) held.push(session)
        return { error: store.fails ? { name: 'AuthSessionMissingError' } : null }
      },
      signInWithPassword: async ({ password }) => {
        tried.push(password)
        if (others instanceof Error) throw others
        return { data: { user: { app_metadata: metadata } }, error: password === known ? null : (others as object) }
      },
      signOut: async (options) => {
        if (options.scope === 'local') store.ended += 1
      },
    },
    deriveKey: (password, salt, cost, keyLength) => pbkdf2Sync(password, salt, cost, keyLength, 'sha256'),
  })
  return { calls, flows, held, store, tried }
}

const refusal = (code: string) => ({ kind: 'refused', refusal: { code } })

describe('signIn', () => {
  it('sends the password in NFC first', async () => {
    const { flows, tried } = setup({ known: COMPOSED })

    expect(await flows.signIn(EMAIL, DECOMPOSED)).toEqual({ kind: 'signedIn' })
    expect(tried).toEqual([COMPOSED])
  })

  it('tries once more as entered when the NFC form is refused', async () => {
    const { flows, tried } = setup({ known: DECOMPOSED })

    expect(await flows.signIn(EMAIL, DECOMPOSED)).toEqual({ kind: 'signedIn' })
    expect(tried).toEqual([COMPOSED, DECOMPOSED])
  })

  it('answers the generic failure after both forms, and after one when they are the same', async () => {
    const both = setup()
    expect(await both.flows.signIn(EMAIL, DECOMPOSED)).toEqual(refusal('auth_invalidCredentials'))
    expect(both.tried).toEqual([COMPOSED, DECOMPOSED])

    const one = setup()
    expect(await one.flows.signIn(EMAIL, 'plain')).toEqual(refusal('auth_invalidCredentials'))
    expect(one.tried).toEqual(['plain'])
    expect(one.calls).toEqual([])
  })

  it('does not retry on any other answer, and names each', async () => {
    for (const [others, code] of [
      [{ code: 'over_request_rate_limit' }, 'auth_rateLimited'],
      [{ code: undefined }, 'auth_unexpectedError'],
      [{ name: 'AuthRetryableFetchError', status: 0 }, 'error_offline_title'],
      [{ name: 'AuthRetryableFetchError', status: 502 }, 'auth_unexpectedError'],
      [new Error('network'), 'auth_unexpectedError'],
    ] as const) {
      const { flows, tried } = setup({ others })

      expect(await flows.signIn(EMAIL, DECOMPOSED)).toEqual(refusal(code))
      expect(tried).toEqual([COMPOSED])
    }
  })

  it('asks for the code of an unconfirmed account, posting the password as entered', async () => {
    const { calls, flows, tried } = setup({
      answers: { 'signin/unconfirmed': ok({ confirm: 'a@example.com', resendToken: 'token' }) },
      others: { code: 'email_not_confirmed' },
    })

    expect(await flows.signIn(EMAIL, DECOMPOSED)).toEqual({
      email: 'a@example.com',
      kind: 'code',
      resendToken: 'token',
      reset: false,
    })
    expect(tried).toEqual([COMPOSED])
    expect(calls).toEqual([{ body: { email: EMAIL, password: DECOMPOSED }, path: 'signin/unconfirmed' }])
  })

  it('shows what the unconfirmed endpoint refuses', async () => {
    const { flows } = setup({
      answers: { 'signin/unconfirmed': no('auth_rateLimited') },
      others: { code: 'email_not_confirmed' },
    })

    expect(await flows.signIn(EMAIL, 'plain')).toEqual(refusal('auth_rateLimited'))
  })

  it('does not ask again when the account stays unconfirmed after "already confirmed"', async () => {
    const { flows, tried } = setup({
      answers: { 'signin/unconfirmed': ok({ alreadyConfirmed: true }) },
      others: { code: 'email_not_confirmed' },
    })

    expect(await flows.signIn(EMAIL, 'plain')).toEqual(refusal('auth_unexpectedError'))
    expect(tried).toEqual(['plain', 'plain'])
  })
  it('ends the session of a contested account and sends it to forgot password', async () => {
    const { flows, store } = setup({ metadata: { contested_signup: '2026-01-01' } })

    expect(await flows.signIn(EMAIL, 'right')).toEqual({ email: EMAIL, kind: 'forgotPassword' })
    expect(store.ended).toBe(1)
  })
})

describe('the calls that need a proof of work', () => {
  const proofOf = (body: unknown) => {
    const { proofOfWork, ...rest } = body as { proofOfWork: string }
    const payload = JSON.parse(Buffer.from(proofOfWork, 'base64').toString('utf8')) as { solution: { counter: number } }
    return { counter: payload.solution.counter, rest }
  }

  it('signs up with a solved challenge and answers the code step with the resend token', async () => {
    const { calls, flows } = setup({ answers: { signup: ok({ ok: true, resendToken: 'token' }) } })

    expect(await flows.signUp(EMAIL, DECOMPOSED)).toEqual({
      email: EMAIL,
      kind: 'code',
      resendToken: 'token',
      reset: false,
    })
    expect(calls.map((call) => call.path)).toEqual(['challenge', 'signup'])
    expect(proofOf(calls[1].body)).toEqual({ counter: 3, rest: { email: EMAIL, password: DECOMPOSED } })
  })

  it('resends a sign-up code with its token, and a reset code through forgot password', async () => {
    const { calls, flows } = setup({
      answers: { 'password/forgot': ok({ ok: true }), 'signup/resend': ok({ ok: true }) },
    })

    expect((await flows.resend({ email: EMAIL, resendToken: 'token', reset: false })).ok).toBe(true)
    expect(calls[1].path).toBe('signup/resend')
    expect(proofOf(calls[1].body)).toEqual({ counter: 3, rest: { email: EMAIL, resendToken: 'token' } })

    expect((await flows.resend({ email: EMAIL, reset: true })).ok).toBe(true)
    expect(calls[3].path).toBe('password/forgot')
    expect(proofOf(calls[3].body).rest).toEqual({ email: EMAIL })
  })

  it('asks for a reset code', async () => {
    const { calls, flows } = setup({ answers: { 'password/forgot': ok({ ok: true }) } })

    expect(await flows.forgot(EMAIL)).toEqual({ email: EMAIL, kind: 'code', reset: true })
    expect(proofOf(calls[1].body).rest).toEqual({ email: EMAIL })
  })

  it('posts nothing without a challenge, or with one it cannot solve', async () => {
    const none = setup({ answers: { challenge: no('error_offline_title') } })
    expect(await none.flows.signUp(EMAIL, 'plain')).toEqual(refusal('error_offline_title'))
    expect(none.calls.map((call) => call.path)).toEqual(['challenge'])

    const broken = setup({ answers: { challenge: ok({ parameters: {} }) } })
    expect(await broken.flows.forgot(EMAIL)).toEqual(refusal('auth_unexpectedError'))
    expect(broken.calls.map((call) => call.path)).toEqual(['challenge'])
  })

  it('shows what sign-up refuses', async () => {
    const { flows } = setup({ answers: { signup: no('auth_passwordBreached') } })

    expect(await flows.signUp(EMAIL, 'plain')).toEqual(refusal('auth_passwordBreached'))
  })
})

describe('confirm', () => {
  it('stores the session of a confirmed sign-up, which signs in', async () => {
    const { calls, flows, held } = setup({ answers: { 'signup/confirm': ok({ next: 'profile', session: SESSION }) } })

    expect(await flows.confirm({ email: EMAIL, reset: false }, '12345678')).toEqual({ kind: 'signedIn' })
    expect(calls).toEqual([{ body: { code: '12345678', email: EMAIL }, path: 'signup/confirm' }])
    expect(held).toEqual([SESSION])
  })

  it('answers the generic failure when the session cannot be stored', async () => {
    const { flows } = setup({
      answers: { 'signup/confirm': ok({ next: 'profile', session: SESSION }) },
      storeFails: true,
    })

    expect(await flows.confirm({ email: EMAIL, reset: false }, '12345678')).toEqual(refusal('auth_unexpectedError'))
  })

  it('does not repeat a step the server took when storing the session failed', async () => {
    const answers = { 'password/new': ok({ ok: true }), 'signup/confirm': ok({ next: 'profile', session: SESSION }) }
    const code = setup({ answers, storeFails: true })
    await code.flows.confirm({ email: EMAIL, reset: false }, '12345678')
    code.store.fails = false
    expect(await code.flows.confirm({ email: EMAIL, reset: false }, '12345678')).toEqual({ kind: 'signedIn' })
    expect(code.calls.map((call) => call.path)).toEqual(['signup/confirm'])

    const password = setup({ answers, storeFails: true })
    await password.flows.choosePassword(SESSION, 'new-password')
    password.store.fails = false
    expect(await password.flows.choosePassword(SESSION, 'new-password')).toEqual({ kind: 'signedIn' })
    expect(password.calls.map((call) => call.path)).toEqual(['password/new'])
  })

  it('sends a different password again, and asks the server again once a step has signed in', async () => {
    const { calls, flows, store } = setup({
      answers: { 'password/new': ok({ ok: true }), 'signup/confirm': ok({ next: 'profile', session: SESSION }) },
      storeFails: true,
    })
    await flows.choosePassword(SESSION, 'first-password')
    store.fails = false
    await flows.choosePassword(SESSION, 'second-password')
    await flows.choosePassword(SESSION, 'second-password')
    await flows.confirm({ email: EMAIL, reset: false }, '12345678')
    await flows.confirm({ email: EMAIL, reset: false }, '12345678')

    expect(calls.map((call) => (call.body as { password?: string }).password ?? call.path)).toEqual([
      'first-password',
      'second-password',
      'second-password',
      'signup/confirm',
      'signup/confirm',
    ])
  })

  it('holds a reset session back until the password is chosen', async () => {
    const { calls, flows, held } = setup({
      answers: {
        'password/new': ok({ ok: true }),
        'password/reset/confirm': ok({ next: 'choosePassword', session: SESSION }),
      },
    })

    const step = await flows.confirm({ email: EMAIL, reset: true }, '12345678')
    expect(step).toEqual({ kind: 'choosePassword', reset: true, session: SESSION })
    expect(calls[0].path).toBe('password/reset/confirm')
    expect(held).toEqual([])

    expect(await flows.choosePassword(SESSION, DECOMPOSED)).toEqual({ kind: 'signedIn' })
    expect(calls[1]).toEqual({ body: { password: DECOMPOSED }, path: 'password/new', token: 'access' })
    expect(held).toEqual([SESSION])
  })

  it('stays signed out when the new password is refused', async () => {
    const { flows, held } = setup({ answers: { 'password/new': no('auth_passwordBreached') } })

    expect(await flows.choosePassword(SESSION, 'plain')).toEqual(refusal('auth_passwordBreached'))
    expect(held).toEqual([])
  })

  it('sends a contested account to forgot password, with or without a session', async () => {
    for (const answer of [
      { next: 'forgotPassword' },
      { next: 'forgotPassword', session: SESSION },
      { next: 'profile' },
    ]) {
      const { flows, held } = setup({ answers: { 'signup/confirm': ok(answer) } })

      expect(await flows.confirm({ email: EMAIL, reset: false }, '12345678')).toEqual({
        email: EMAIL,
        kind: 'forgotPassword',
      })
      expect(held).toEqual([])
    }
  })

  it('shows a wrong code', async () => {
    const { flows } = setup({ answers: { 'signup/confirm': no('auth_codeWrong') } })

    expect(await flows.confirm({ email: EMAIL, reset: false }, '1')).toEqual(refusal('auth_codeWrong'))
  })
})

describe('completeProfile', () => {
  it('posts the profile as the signed-in account', async () => {
    const { calls, flows } = setup({ answers: { profile: ok({ ok: true }) } })

    expect((await flows.completeProfile({ gradingScale: 'FB', username: 'ada' })).ok).toBe(true)
    expect(calls).toEqual([{ body: { gradingScale: 'FB', username: 'ada' }, path: 'profile', token: 'access' }])
  })

  it('posts nothing without a session', async () => {
    const { calls, flows } = setup({ stored: null })

    expect(await flows.completeProfile({ gradingScale: 'V', username: 'ada' })).toEqual({
      ok: false,
      refusal: { code: 'auth_sessionEnded' },
    })
    expect(calls).toEqual([])
  })

  it('answers offline, not signed out, when the session could not be renewed', async () => {
    const offline = setup({ renewal: { name: 'AuthRetryableFetchError', status: 0 }, stored: null })
    expect(await offline.flows.completeProfile({ gradingScale: 'V', username: 'ada' })).toEqual(
      no('error_offline_title'),
    )

    const outage = setup({ renewal: { name: 'AuthRetryableFetchError', status: 503 }, stored: null })
    expect(await outage.flows.completeProfile({ gradingScale: 'V', username: 'ada' })).toEqual(
      no('auth_unexpectedError'),
    )
  })
})
