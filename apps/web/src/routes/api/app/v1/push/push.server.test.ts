/** The push routes on Postgres, as a Bearer caller; the sender is a spy. */
import { appCall } from '$lib/auth/app/appRequest.fixture'
import { liveDeviceTokens } from '$lib/entities/feed/notification/push/device/rows.server'
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { requestLocals } from '$lib/infra/remote/harness/testHarness'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as register } from './register/+server'
import { POST as test } from './test/+server'
import { POST as unregister } from './unregister/+server'

const sender = vi.hoisted(() => ({ sendDevicePush: vi.fn(async (device: { token: string }) => device.token !== '') }))
vi.mock('$lib/entities/feed/notification/push/device/send.server', () => sender)
const failures = vi.hoisted(() => ({
  logServerFailure: vi.fn(async (source: string, message: string) => source + message),
}))
vi.mock('$lib/infra/logging/failure.server', () => failures)

type Locals = Awaited<ReturnType<typeof requestLocals>>
interface Row {
  apns_environment: null | string
  bundle_id: string
  installation_id: string
  session_id: string
  token: string
  user_fk: number
}

let alice = {} as SeedUser
let bob = {} as SeedUser

const rows = () =>
  sql<Row[]>`select * from public.device_push_tokens where user_fk in (${alice.userId}, ${bob.userId}) order by id`

const registration = (over: object = {}) => ({
  apnsEnvironment: 'sandbox',
  appVersion: '1.0.0',
  bundleId: 'rocks.grnyte',
  installationId: randomUUID(),
  platform: 'ios',
  token: `token-${randomUUID()}`,
  transport: 'apns',
  ...over,
})

/** Registers and returns the body sent, after asserting the answer names neither secret. */
async function registered(locals: Locals, over: object = {}) {
  const body = registration(over)
  const response = await appCall(register, 'push/register', { body, locals })
  const text = await response.text()
  expect({ status: response.status, text }).toEqual({ status: 200, text: '{"ok":true}' })
  return body
}

beforeAll(async () => {
  if (!reachable) return
  ;[alice, bob] = await Promise.all([createThrowawayUser('push_alice'), createThrowawayUser('push_bob')])
})

beforeEach(async () => {
  sender.sendDevicePush.mockClear()
  failures.logServerFailure.mockClear()
  if (reachable) await sql`delete from public.device_push_tokens where user_fk in (${alice.userId}, ${bob.userId})`
})

afterAll(async () => {
  if (reachable) {
    // A first registration writes a settings row, which the account's row points back at.
    await sql`update public.users set user_settings_fk = null where id in (${alice.userId}, ${bob.userId})`
    await sql`delete from public.user_settings where user_fk in (${alice.userId}, ${bob.userId})`
    await Promise.all([dropThrowawayUser(alice), dropThrowawayUser(bob)])
  }
  await sql.end()
})

describe.skipIf(!reachable)('push/register', () => {
  it('stores one row for the installation, owned by the caller and its session', async () => {
    const locals = await requestLocals(alice.authId)
    const sent = await registered(locals)

    expect(await rows()).toMatchObject([
      {
        apns_environment: 'sandbox',
        bundle_id: 'rocks.grnyte',
        installation_id: sent.installationId,
        session_id: locals.claims.session_id,
        token: sent.token,
        user_fk: alice.userId,
      },
    ])
  })

  it('starts the digests of a first installation now, and of no later one while the first is signed in', async () => {
    const marks = () =>
      sql<{ pushed: Date | null; seen: Date | null }[]>`
        select pushed_up_to_event_at as pushed, seen_up_to_event_at as seen
        from public.user_settings where user_fk = ${alice.userId}`
    const longAgo = new Date('1999-01-01T00:00:00Z')
    await sql`insert into public.user_settings (auth_user_fk, user_fk, seen_up_to_event_at)
      values (${alice.authId}, ${alice.userId}, ${longAgo})
      on conflict (user_fk) do update set pushed_up_to_event_at = null, seen_up_to_event_at = ${longAgo}`
    const locals = await requestLocals(alice.authId)

    await registered(locals)
    const [first] = await marks()
    expect(first.pushed).not.toBeNull()
    expect(first.seen).toEqual(first.pushed)
    expect(first.seen).not.toEqual(longAgo)

    await sql`update public.user_settings set pushed_up_to_event_at = ${longAgo}, seen_up_to_event_at = ${longAgo}
      where user_fk = ${alice.userId}`
    await registered(locals, { installationId: randomUUID() })
    expect(await marks()).toEqual([{ pushed: longAgo, seen: longAgo }])

    // Signed out from elsewhere, then back in on the same phone: the digests stopped in between.
    await sql`delete from auth.sessions where user_id = ${alice.authId}`
    await registered(await requestLocals(alice.authId))
    const [again] = await marks()
    expect(again.seen).toEqual(again.pushed)
    expect(again.seen).not.toEqual(longAgo)
  })

  it('replaces the token when the same installation registers a new one', async () => {
    const locals = await requestLocals(alice.authId)
    const { installationId } = await registered(locals)
    const rotated = await registered(locals, { installationId })

    expect((await rows()).map((row) => row.token)).toEqual([rotated.token])
  })

  it('moves a token to the account now registering it', async () => {
    const { token } = await registered(await requestLocals(alice.authId))
    await registered(await requestLocals(bob.authId), { token })

    expect((await rows()).map((row) => [row.token, row.user_fk])).toEqual([[token, bob.userId]])
  })

  it('hands the installation to the next account signed in on it', async () => {
    const { installationId } = await registered(await requestLocals(alice.authId))
    await registered(await requestLocals(bob.authId), { installationId })

    expect((await rows()).map((row) => row.user_fk)).toEqual([bob.userId])
  })

  it('keeps one row per session when a reinstall registers under a new installation id', async () => {
    const locals = await requestLocals(alice.authId)
    await registered(locals)
    const second = await registered(locals)

    expect((await rows()).map((row) => row.installation_id)).toEqual([second.installationId])
  })

  it('refuses an app ID this stack does not list, and stores nothing', async () => {
    const response = await appCall(register, 'push/register', {
      body: registration({ bundleId: 'rocks.other' }),
      locals: await requestLocals(alice.authId),
    })

    expect([response.status, await response.json()]).toEqual([
      400,
      { error: { code: 'invalid_request', field: 'bundleId' } },
    ])
    expect(await rows()).toEqual([])
  })

  it('refuses an APNs token without its environment', async () => {
    const response = await appCall(register, 'push/register', {
      body: registration({ apnsEnvironment: undefined }),
      locals: await requestLocals(alice.authId),
    })

    expect(await response.json()).toEqual({ error: { code: 'invalid_request', field: 'apnsEnvironment' } })
    expect(await rows()).toEqual([])
  })

  it('stores no Apple environment for a token that is not an APNs one', async () => {
    await registered(await requestLocals(alice.authId), { platform: 'android', transport: 'fcm' })

    expect((await rows()).map((row) => row.apns_environment)).toEqual([null])
  })

  it('refuses a caller without a Bearer', async () => {
    const response = await appCall(register, 'push/register', { body: registration() })

    expect(response.status).toBe(401)
  })
})

describe.skipIf(!reachable)('push/unregister', () => {
  it('deletes by the token alone, without a Bearer', async () => {
    const { token } = await registered(await requestLocals(alice.authId))
    const kept = await registered(await requestLocals(bob.authId))

    const response = await appCall(unregister, 'push/unregister', { body: { token } })

    expect(await response.text()).toBe('{"ok":true}')
    expect((await rows()).map((row) => row.token)).toEqual([kept.token])
  })

  it("deletes the calling session's row for a Bearer that names no token", async () => {
    const locals = await requestLocals(alice.authId)
    await registered(locals)
    const other = await registered(await requestLocals(alice.authId))

    await appCall(unregister, 'push/unregister', { locals })

    expect((await rows()).map((row) => row.token)).toEqual([other.token])
  })

  it('answers a Bearer that no longer verifies as an ended session, so the app refreshes', async () => {
    const response = await appCall(unregister, 'push/unregister', { headers: { authorization: 'Bearer expired' } })

    expect([response.status, await response.json()]).toEqual([401, { error: { code: 'auth_sessionEnded' } }])
  })

  it('refuses a call with neither a token nor a Bearer', async () => {
    const response = await appCall(unregister, 'push/unregister')

    expect(await response.json()).toEqual({ error: { code: 'invalid_request', field: 'token' } })
  })
})

describe.skipIf(!reachable)('push/test', () => {
  it("sends to the calling session's row of the named installation only", async () => {
    const locals = await requestLocals(alice.authId)
    const mine = await registered(locals)
    await registered(await requestLocals(alice.authId))
    await registered(await requestLocals(bob.authId))

    const response = await appCall(test, 'push/test', { body: { installationId: mine.installationId }, locals })

    expect(await response.text()).toBe('{"delivered":true}')
    expect(sender.sendDevicePush.mock.calls.map(([device]) => device.token)).toEqual([mine.token])
  })

  it("sends nothing for another session's installation, the caller's own or another account's", async () => {
    const locals = await requestLocals(alice.authId)
    const elsewhere = await registered(await requestLocals(alice.authId))
    const theirs = await registered(await requestLocals(bob.authId))

    for (const { installationId } of [elsewhere, theirs]) {
      const response = await appCall(test, 'push/test', { body: { installationId }, locals })
      expect(await response.json()).toEqual({ delivered: false })
    }
    expect(sender.sendDevicePush).not.toHaveBeenCalled()
    // Each miss is recorded by user, never by token or installation id.
    expect(failures.logServerFailure.mock.calls).toEqual([
      ['push', `test not sent: no app registration stored for user ${alice.userId} (unknown)`],
      ['push', `test not sent: no app registration stored for user ${alice.userId} (unknown)`],
    ])
  })
})

describe.skipIf(!reachable)('a session that ended', () => {
  it('loses its row at the next read, as after "Sign out other devices" or a password change', async () => {
    const current = await requestLocals(alice.authId)
    const kept = await registered(current)
    const other = await requestLocals(alice.authId)
    await registered(other)
    // What GoTrue does to the other sessions in both cases.
    await sql`delete from auth.sessions where id = ${other.claims.session_id ?? null}`

    expect((await liveDeviceTokens([alice.userId])).map((row) => row.token)).toEqual([kept.token])
    expect((await rows()).map((row) => row.token)).toEqual([kept.token])
  })
})
