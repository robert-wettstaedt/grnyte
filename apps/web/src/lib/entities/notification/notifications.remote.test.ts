// @vitest-environment node
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { asRequest } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { sendTestPush } from './notifications.remote'

const sent = vi.hoisted(() => vi.fn(async () => ({})))

// A VAPID pair, so a send is attempted and observable; `web-push` itself never leaves the process.
vi.mock('$env/dynamic/private', async (actual) => ({
  env: { ...(await actual<{ env: Record<string, string> }>()).env, PRIVATE_VAPID_KEY: 'test-private' },
}))
vi.mock('$env/dynamic/public', async (actual) => ({
  env: { ...(await actual<{ env: Record<string, string> }>()).env, PUBLIC_VAPID_KEY: 'test-public' },
}))
vi.mock('web-push', () => ({
  default: { sendNotification: sent, setVapidDetails: () => {}, WebPushError: class extends Error {} },
}))

describe.skipIf(!reachable)('sendTestPush', () => {
  let me: SeedUser
  let other: SeedUser
  const mine = 'https://push.example/mine'
  const theirs = 'https://push.example/theirs'

  beforeAll(async () => {
    me = await createThrowawayUser('testpush-me')
    other = await createThrowawayUser('testpush-other')
    await sql`
      insert into push_subscriptions (auth, auth_user_fk, endpoint, p256dh, user_fk) values
        ('a', ${me.authId}, ${mine}, 'p', ${me.userId}),
        ('a', ${other.authId}, ${theirs}, 'p', ${other.userId})`
  })
  afterAll(async () => {
    await sql`delete from client_error_logs where error like ${`%no subscription stored for user ${me.userId} %`}`
    await sql`delete from push_subscriptions where endpoint in (${mine}, ${theirs})`
    await dropThrowawayUser(me)
    await dropThrowawayUser(other)
  })
  beforeEach(() => sent.mockClear())

  it('sends to the caller’s own device', async () => {
    const result = await asRequest(me.authId, () => sendTestPush({ endpoint: mine }))
    expect(result).toEqual({ data: { delivered: true } })
    expect(sent).toHaveBeenCalledTimes(1)
  })

  it('sends nothing to another user’s device', async () => {
    const result = await asRequest(me.authId, () => sendTestPush({ endpoint: theirs }))
    expect(result).toEqual({ data: { delivered: false } })
    expect(sent).not.toHaveBeenCalled()
  })
})
