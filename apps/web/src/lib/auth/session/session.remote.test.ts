// @vitest-environment node
import { getRequestEvent } from '$app/server'
import { formError } from '$lib/components/forms/validation/schemas'
import {
  createThrowawayUser,
  dropThrowawayUser,
  reachable,
  seedUsers,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { asAnonymousRequest, asRequest, callForm, statusOf } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { signedInDevices, signOut, signOutDevice, signOutOthers } from './session.remote'

describe('signOut', () => {
  /** What the form answered: its issues, or the redirect Kit throws. */
  const submit = async (redirectTo: string) => {
    const auth = { signOut: vi.fn(async () => ({ error: null })) }
    try {
      const { issues } = await asAnonymousRequest({ auth }, () =>
        callForm<{ issues?: unknown[] }>(signOut, { redirectTo }),
      )
      return { issues, signedOut: auth.signOut.mock.calls.length }
    } catch (thrown) {
      const { location, status } = thrown as { location?: string; status?: number }
      return { location, signedOut: auth.signOut.mock.calls.length, status }
    }
  }

  it.each(['//evil.example', 'https://evil.example'])('refuses %s as the page to land on', async (redirectTo) => {
    const answer = await submit(redirectTo)
    expect(answer.issues).toHaveLength(1)
    expect(answer.signedOut).toBe(0)
  })

  it('signs out and lands on a same-origin path with a 303', async () => {
    expect(await submit('/regions/invitations/abc')).toEqual({
      location: '/regions/invitations/abc',
      signedOut: 1,
      status: 303,
    })
  })
})

let user: SeedUser

beforeAll(async () => {
  if (!reachable) return
  ;({ user } = await seedUsers({ user: 'user@grnyte.rocks' }))
})

vi.mock('$lib/auth/session/authServer.server', () => ({
  // The session client a test passes in stands for the caller's GoTrue client (`callerAuthServer`).
  supabaseAuthServerAs: () => getRequestEvent().locals.supabase.auth,
}))

describe.skipIf(!reachable)('signed-in devices', () => {
  let me: SeedUser
  let other: SeedUser
  beforeAll(async () => {
    me = await createThrowawayUser('devices-me')
    other = await createThrowawayUser('devices-other')
  })
  afterAll(async () => {
    await dropThrowawayUser(me)
    await dropThrowawayUser(other)
  })

  /** A session GoTrue would record with the browser's address and user agent. */
  const browserSession = async (user: SeedUser) =>
    (
      await sql<{ id: string }[]>`
        insert into auth.sessions (id, user_id, created_at, ip, user_agent, refreshed_at)
        values (gen_random_uuid(), ${user.authId}, now(), '203.0.113.7', 'Mozilla/5.0 Probe', now() at time zone 'UTC') returning id`
    )[0].id
  const exists = async (id: string) => (await sql`select 1 from auth.sessions where id = ${id}`).length === 1
  const own = () => getRequestEvent().locals.claims?.session_id ?? ''

  it('lists only the caller’s sessions, the calling one marked, with no address or browser', async () => {
    const phone = await browserSession(me)
    await browserSession(other)

    const { current, devices } = await asRequest(me.authId, async () => ({
      current: own(),
      devices: await signedInDevices(),
    }))

    expect(devices.map((device) => device.id).sort()).toEqual([current, phone].sort())
    expect(devices.find((device) => device.id === current)?.current).toBe(true)
    for (const device of devices)
      expect(Object.keys(device).sort()).toEqual(['activeAt', 'current', 'id', 'signedInAt'])
  })

  it('signs out another of the caller’s devices', async () => {
    const phone = await browserSession(me)
    await asRequest(me.authId, () => signOutDevice({ id: phone }))
    expect(await exists(phone)).toBe(false)
  })

  it('signs out nothing for another account’s session, and refuses the calling one', async () => {
    const theirs = await browserSession(other)
    await asRequest(me.authId, () => signOutDevice({ id: theirs }))
    expect(await exists(theirs)).toBe(true)

    const status = await statusOf(() => asRequest(me.authId, () => signOutDevice({ id: own() })))
    expect(status).toBe(400)
  })

  it('refuses both to a revoked session', async () => {
    const signOut = vi.fn(async () => ({ error: null }))
    const revoked = (run: () => Promise<unknown>) =>
      asRequest(
        me.authId,
        async () => {
          await sql`delete from auth.sessions where id = ${own()}`
          return run()
        },
        { auth: { signOut } },
      ).catch((cause: { body?: unknown }) => cause.body)

    expect(await revoked(() => signedInDevices())).toEqual({ message: formError('auth_sessionEnded') })
    expect(await revoked(() => signOutDevice({ id: crypto.randomUUID() }))).toEqual({
      message: formError('auth_sessionEnded'),
    })
  })
})

describe.skipIf(!reachable)('signOutOthers', () => {
  it('asks GoTrue to end the other sessions only, never this one', async () => {
    const signOut = vi.fn(async () => ({ error: null }))
    await asRequest(user.authId, () => signOutOthers(), { auth: { signOut } })
    expect(signOut).toHaveBeenCalledExactlyOnceWith({ scope: 'others' })
  })
})
