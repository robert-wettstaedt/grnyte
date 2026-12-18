/** Every refused caller gets 401, which the device queue holds and resends (`powersync/queue.ts`, `HOLD`). */
import { isHttpError } from '@sveltejs/kit'
import { describe, expect, it, vi } from 'vitest'

vi.mock('$lib/db/db.server', () => ({ db: {} }))
const zeroCaller = vi.fn()
vi.mock('./caller.server', () => ({ zeroCaller }))

const { handleSyncMutate } = await import('./syncMutate.server')

async function statusFor(reason: string): Promise<number | undefined> {
  zeroCaller.mockResolvedValue({ ok: false, reason })
  try {
    await handleSyncMutate(new Request('http://localhost/api/sync/mutate', { method: 'POST' }))
  } catch (thrown) {
    if (isHttpError(thrown)) return thrown.status
    throw thrown
  }
  return undefined
}

describe('write route refusals', () => {
  it('answers 401 while the signing keys cannot be fetched, so queued writes survive', async () => {
    expect(await statusFor('unavailable')).toBe(401)
  })

  it('answers 401 for an expired and for a forged token alike', async () => {
    expect(await statusFor('expired')).toBe(401)
    expect(await statusFor('invalid')).toBe(401)
  })
})
