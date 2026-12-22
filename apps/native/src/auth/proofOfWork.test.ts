import { createChallenge, verifySolution, type Payload } from 'altcha-lib'
import { deriveKey as serverDeriveKey } from 'altcha-lib/algorithms/pbkdf2'
import { pbkdf2Sync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { solve, type DeriveKey } from './proofOfWork'

const secrets = { hmacKeySignatureSecret: 'key-secret', hmacSignatureSecret: 'secret' }
/** The server's settings but for the cost and the counter, kept small. */
const issue = (counter: number) =>
  createChallenge({ algorithm: 'PBKDF2/SHA-256', cost: 10, counter, deriveKey: serverDeriveKey, ...secrets })

const deriveKey: DeriveKey = (password, salt, cost, keyLength) => pbkdf2Sync(password, salt, cost, keyLength, 'sha256')

describe('solve', () => {
  it('answers the payload the server accepts', async () => {
    const challenge = await issue(137)

    const encoded = await solve(challenge, deriveKey)

    // Read as the server reads the posted field.
    const payload = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8')) as Payload
    expect(payload.solution.counter).toBe(137)
    expect(await verifySolution({ ...payload, deriveKey: serverDeriveKey, ...secrets })).toMatchObject({
      verified: true,
    })
  })

  it('gives up on a challenge no counter solves', async () => {
    const challenge = await issue(1)
    challenge.parameters.keyPrefix = 'zz'

    await expect(solve(challenge, deriveKey, 50)).rejects.toThrow()
  })
})
