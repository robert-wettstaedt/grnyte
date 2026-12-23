import { describe, expect, it } from 'vitest'
import { guard } from './guard'

const holding = (value: null | string) => ({ getItem: async () => value })
const DAY_S = 86_400

describe('guard', () => {
  it('opens the app for the stored account, also when its token expired a day ago', async () => {
    const expired = { access_token: 't', expires_at: Math.floor(Date.now() / 1000) - DAY_S, user: { id: 'a' } }

    expect(await guard(holding(JSON.stringify(expired)))).toEqual({ account: 'a', show: 'app', token: 't' })
  })

  it('shows sign-in when nothing is stored', async () => {
    expect(await guard(holding(null))).toEqual({ show: 'signIn' })
  })

  it('shows sign-in for a stored value that is not a session', async () => {
    expect(await guard(holding('not json'))).toEqual({ show: 'signIn' })
    expect(await guard(holding('{"user":{}}'))).toEqual({ show: 'signIn' })
  })

  it('asks to try again when the store cannot be read, and decides nothing', async () => {
    const locked = { getItem: () => Promise.reject(new Error('locked')) }

    expect(await guard(locked)).toEqual({ show: 'tryAgain' })
  })
})
