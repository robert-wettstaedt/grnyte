/** `GET /api/app/v1/challenge`: the server signs it, so it goes back as it came. */
export interface Challenge {
  parameters: { cost: number; keyLength: number; keyPrefix: string; nonce: string; salt: string }
}

/** PBKDF2 with SHA-256, the one algorithm the server issues. */
export type DeriveKey = (password: Uint8Array, salt: Uint8Array, cost: number, keyLength: number) => Uint8Array

/** The server draws its counter below 3 001. */
const MAX_COUNTER = 100_000
/** Derivations between two pauses that let the screen draw. */
const BATCH = 50

const bytes = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (byte) => parseInt(byte, 16))
const hex = (buffer: Uint8Array) => Array.from(buffer, (byte) => byte.toString(16).padStart(2, '0')).join('')

/**
 * The counter whose derived key starts with the challenge's prefix, as the field the server reads:
 * base64 of the challenge and the solution. The password is the nonce and the counter as a big-endian uint32.
 */
export async function solve(challenge: Challenge, deriveKey: DeriveKey, maxCounter = MAX_COUNTER): Promise<string> {
  const { cost, keyLength, keyPrefix, nonce, salt } = challenge.parameters
  const saltBytes = bytes(salt)
  const password = new Uint8Array(nonce.length / 2 + 4)
  password.set(bytes(nonce))
  const view = new DataView(password.buffer)
  for (let counter = 0; counter <= maxCounter; counter++) {
    view.setUint32(password.length - 4, counter, false)
    const derivedKey = hex(deriveKey(password, saltBytes, cost, keyLength))
    if (derivedKey.startsWith(keyPrefix)) return btoa(JSON.stringify({ challenge, solution: { counter, derivedKey } }))
    if (counter % BATCH === BATCH - 1) await new Promise((resolve) => setTimeout(resolve, 0))
  }
  throw new Error('no counter solves this challenge')
}
