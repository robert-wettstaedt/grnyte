import { expect, test } from 'vitest'
import { endsSignUp, next } from './next'

const SESSION = { access_token: 'a', refresh_token: 'r' }
const email = 'ada@example.com'
const mailed = { email, kind: 'code', resendToken: 'token', reset: false } as const

test.each(['create-account', 'forgot', 'sign-in'] as const)(
  'a mailed code opens over %s, which gets the address back',
  (from) => {
    expect(next(from, mailed, 7)).toEqual({
      held: { code: { ...mailed, from, sentAt: 7 }, email },
      pages: ['code'],
      restart: false,
    })
  },
)

test('a confirmed code that needs a password leads there over sign in, and the used code is gone', () => {
  const choose = { kind: 'choosePassword', reset: true, session: SESSION } as const
  expect(next('code', choose, 7)).toEqual({
    held: { choose },
    pages: ['sign-in', 'new-password'],
    restart: true,
  })
})

test('a contested address leads to the reset page over sign in, with the address and the reason', () => {
  expect(next('code', { email, kind: 'forgotPassword' }, 7)).toEqual({
    held: { contested: true, email },
    pages: ['sign-in', 'forgot'],
    restart: true,
  })
})

test('a refusal and a sign-in open nothing', () => {
  expect(next('sign-in', { kind: 'refused', refusal: { code: 'auth_rateLimited' } }, 7)).toBeUndefined()
  expect(next('code', { kind: 'signedIn' }, 7)).toBeUndefined()
})

test('a sign-up ends with its code, or with the first password chosen after it, and a reset never does', () => {
  const code = { ...mailed, from: 'create-account', sentAt: 7 } as const
  expect(endsSignUp({ code })).toBe(true)
  expect(endsSignUp({ choose: { reset: false, session: SESSION } })).toBe(true)
  expect(endsSignUp({ choose: { reset: true, session: SESSION } })).toBe(false)
  expect(endsSignUp({ code: { ...code, reset: true } })).toBe(false)
  expect(endsSignUp({})).toBe(false)
})
