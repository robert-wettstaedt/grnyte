import { describe, expect, it } from 'vitest'
import { signIn } from './signIn'

const COMPOSED = 'caf\u00e9'
const DECOMPOSED = 'cafe\u0301'

/** An auth service that knows one password and answers `others` with the given error. */
const service = (known: string, others: unknown = { code: 'invalid_credentials' }) => {
  const tried: string[] = []
  return {
    auth: {
      signInWithPassword: async ({ password }: { email: string; password: string }) => {
        tried.push(password)
        if (others instanceof Error) throw others
        return { error: password === known ? null : (others as { code?: string }) }
      },
    },
    tried,
  }
}

describe('signIn', () => {
  it('sends the password in NFC first', async () => {
    const { auth, tried } = service(COMPOSED)

    expect(await signIn(auth, 'a@example.com', DECOMPOSED)).toBe('signedIn')
    expect(tried).toEqual([COMPOSED])
  })

  it('tries once more as entered when the NFC form is refused', async () => {
    const { auth, tried } = service(DECOMPOSED)

    expect(await signIn(auth, 'a@example.com', DECOMPOSED)).toBe('signedIn')
    expect(tried).toEqual([COMPOSED, DECOMPOSED])
  })

  it('answers wrong credentials after both forms, and after one when they are the same', async () => {
    const both = service('other')
    expect(await signIn(both.auth, 'a@example.com', DECOMPOSED)).toBe('wrongCredentials')
    expect(both.tried).toEqual([COMPOSED, DECOMPOSED])

    const one = service('other')
    expect(await signIn(one.auth, 'a@example.com', 'plain')).toBe('wrongCredentials')
    expect(one.tried).toEqual(['plain'])
  })

  it('does not retry on any other answer', async () => {
    for (const other of [{ code: 'over_request_rate_limit' }, { code: undefined }, new Error('network')]) {
      const { auth, tried } = service('other', other)

      expect(await signIn(auth, 'a@example.com', DECOMPOSED)).toBe('failed')
      expect(tried).toEqual([COMPOSED])
    }
  })

  it('sends an unconfirmed address to the web app', async () => {
    const { auth, tried } = service('other', { code: 'email_not_confirmed' })

    expect(await signIn(auth, 'a@example.com', DECOMPOSED)).toBe('finishInWebApp')
    expect(tried).toEqual([COMPOSED])
  })
})
