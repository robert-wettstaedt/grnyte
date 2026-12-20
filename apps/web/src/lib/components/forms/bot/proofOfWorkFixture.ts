import { solveChallenge } from 'altcha-lib'
import { deriveKey } from 'altcha-lib/algorithms/pbkdf2'
import { issueChallenge } from './proofOfWork.server'

/**
 * A genuine, unspent solve, encoded the way the widget posts it. Returns the nonce for cleanup.
 * Counter 1 keeps it to one key derivation; `proofOfWork.server.test.ts` pins the real cost.
 */
export async function solvedProofOfWork(): Promise<{ encoded: string; nonce: string }> {
  const challenge = await issueChallenge(1)
  const solution = await solveChallenge({ challenge, deriveKey })
  const encoded = Buffer.from(JSON.stringify({ challenge, solution })).toString('base64')
  return { encoded, nonce: challenge.parameters.nonce }
}
