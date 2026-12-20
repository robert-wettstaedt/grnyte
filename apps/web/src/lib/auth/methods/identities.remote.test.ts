import { reachable, sql } from '$lib/infra/db/connection/testDb'
import { asRequest, commandRefusal } from '$lib/infra/remote/harness/testHarness'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { sessionCaller, writeGrant } from '../reauth/reauth.server'
import { mailForwardingQuery, signInMethodsQuery, unlinkProvider } from './identities.remote'

// The session client a test passes in stands for the caller's GoTrue client (`callerAuthServer`).
vi.mock('$lib/auth/session/authServer.server', async (actual) => {
  const { getRequestEvent } = await import('$app/server')
  return { ...(await actual()), supabaseAuthServerAs: () => getRequestEvent().locals.supabase.auth }
})

vi.mock('$env/dynamic/private', async (actual) => ({
  env: {
    ...(await actual<{ env: Record<string, string> }>()).env,
    // Every provider var set, so an empty `configured` comes from the origin alone.
    ...Object.fromEntries(
      [
        'APPLE_KEY_ID',
        'APPLE_PRIVATE_KEY',
        'APPLE_SERVICES_ID',
        'APPLE_TEAM_ID',
        'GOOGLE_CLIENT_ID',
        'GOOGLE_CLIENT_SECRET',
      ].map((name) => [name, 'set']),
    ),
  },
}))

const run = crypto.randomUUID().slice(0, 8)
const ids: string[] = []
afterAll(async () => {
  if (reachable) await sql`delete from auth.users where id = any(${ids})`
})

type Method = 'apple' | 'email' | 'google'

/** A confirmed account and its identities, made in one transaction as GoTrue's sign-up makes them. */
async function account(
  local: string,
  domain: string,
  methods: { [K in Method]?: string },
  password: null | string = null,
): Promise<string> {
  const tag = `-${run}-${ids.length}@`
  const email = `${local}${tag}${domain}`
  const id = await sql.begin(async (tx) => {
    const [user] = await tx<{ id: string }[]>`
      insert into auth.users (id, email, email_confirmed_at, encrypted_password)
      values (gen_random_uuid(), ${email}, now(), ${password}) returning id`
    await tx`select set_config('grnyte.auth_user_created', ${user.id}, true)`
    for (const [provider, reported] of Object.entries(methods)) {
      await tx`insert into auth.identities (user_id, provider, provider_id, identity_data)
        values (${user.id}, ${provider}, ${crypto.randomUUID()}, ${tx.json({ email: reported.replace('@', tag) })})`
    }
    return user.id
  })
  ids.push(id)
  return id
}

/** The session client's user endpoints: what GoTrue lists before and after the unlink. */
function sessionClient(
  providers: Method[],
  {
    afterUnlink = async () => {},
    failUnlink = false,
    goneAfterFailure = true,
    movesAddressOf = '',
    relistFails = false,
  } = {},
) {
  let listed = providers.map((provider) => ({ identity_id: `id-${provider}`, provider }))
  let unlinked = false
  const calls: string[] = []
  return {
    calls,
    supabase: {
      auth: {
        getUserIdentities: async () =>
          relistFails && unlinked
            ? { data: null, error: { message: 'down', status: 503 } }
            : { data: { identities: listed }, error: null },
        signOut: async ({ scope }: { scope: string }) => {
          calls.push(`signOut:${scope}`)
          return { error: null }
        },
        unlinkIdentity: async ({ identity_id }: { identity_id: string }) => {
          calls.push(`unlink:${identity_id}`)
          // GoTrue's rule (gotrue.contract): the address moves to a remaining identity's, here one not reporting it verified.
          if (movesAddressOf !== '') {
            await sql`update auth.users u set email = i.identity_data->>'email', email_confirmed_at = null
              from auth.identities i where u.id = ${movesAddressOf} and i.user_id = u.id and i.provider = 'apple'`
          }
          await afterUnlink()
          unlinked = true
          if (!failUnlink || goneAfterFailure) listed = listed.filter((i) => i.identity_id !== identity_id)
          return { data: {}, error: failUnlink ? { message: 'dropped', status: 0 } : null }
        },
      },
    },
  }
}

const events = async (id: string, kind: string) =>
  (
    await sql<
      { n: number }[]
    >`select count(*)::int as n from public.auth_events where auth_user_fk = ${id} and kind = ${kind}`
  )[0].n

/** Confirms `identity.unlink` for `provider` on this request's session, then unlinks. */
const confirmedUnlink = (provider: 'apple' | 'google') => async () => {
  await writeGrant(sessionCaller(), 'identity.unlink', provider, 'email_code')
  return unlinkProvider({ provider })
}

describe.skipIf(!reachable)('signInMethodsQuery', () => {
  it('answers relinks only where the provider owns the address and reports it', async () => {
    const owned = await account('ana', 'gmail.com', { google: 'ana@gmail.com' })
    const foreign = await account('ana', 'example.org', { google: 'ana@example.org' })
    const reportedElse = await account('ana', 'gmail.com', { google: 'other@gmail.com' })

    const relinks = async (id: string) => (await asRequest(id, () => signInMethodsQuery())).providers.google.relinks
    expect([await relinks(owned), await relinks(foreign), await relinks(reportedElse)]).toEqual([true, false, false])
  })

  it('answers linked and canUnlink per provider, and no provider on another origin', async () => {
    const id = await account('both', 'example.org', { apple: 'a@icloud.com', google: 'a@example.org' })

    expect(await asRequest(id, () => signInMethodsQuery())).toEqual({
      configured: [],
      hasPassword: false,
      providers: {
        apple: { canUnlink: true, linked: true, relinks: false },
        google: { canUnlink: true, linked: true, relinks: false },
      },
    })
  })
})

describe.skipIf(!reachable)('mailForwardingQuery', () => {
  // Its lookup fails open inside `notForwarding`, which `suppression.server.test.ts` drives.
  it('always answers a row naming whether Apple is linked', async () => {
    const id = await account('fwd', 'example.org', { apple: 'fwd@icloud.com' })
    expect(await asRequest(id, () => mailForwardingQuery())).toEqual({ address: null, appleLinked: true, id })
  })
})

describe.skipIf(!reachable)('unlinkProvider', () => {
  it('refuses the only identity', async () => {
    const id = await account('only', 'example.org', { google: 'only@example.org' })
    const { supabase } = sessionClient(['google'])

    expect(await commandRefusal(() => asRequest(id, confirmedUnlink('google'), supabase))).toBe(
      'settings_signInMethodsLastMethod',
    )
  })

  it('says the last way in, not a service outage, when another removal won the race and GoTrue was refused', async () => {
    const id = await account('race', 'example.org', { apple: 'race@icloud.com', google: 'race@example.org' })
    // The other device's Apple removal commits while this one is at GoTrue, whose delete the floor then refuses.
    const { supabase } = sessionClient(['apple', 'google'], {
      afterUnlink: () =>
        sql.begin(async (tx) => {
          await tx`select set_config('grnyte.auth_user_created', ${id}, true)`
          await tx`delete from auth.identities where user_id = ${id} and provider = 'apple'`
        }),
      failUnlink: true,
      goneAfterFailure: false,
    })

    expect(await commandRefusal(() => asRequest(id, confirmedUnlink('google'), supabase))).toBe(
      'settings_signInMethodsLastMethod',
    )
  })

  it('refuses when only an email identity without a password would remain', async () => {
    const id = await account('nopw', 'example.org', { email: 'nopw@example.org', google: 'nopw@example.org' })
    const { calls, supabase } = sessionClient(['email', 'google'])

    expect(await commandRefusal(() => asRequest(id, confirmedUnlink('google'), supabase))).toBe(
      'settings_signInMethodsLastMethod',
    )
    expect(calls).toEqual([])
  })

  it('refuses without an identity.unlink grant', async () => {
    const id = await account('nogrant', 'example.org', { email: 'nogrant@example.org', google: 'g@example.org' }, 'h')
    const { supabase } = sessionClient(['email', 'google'])

    expect(await commandRefusal(() => asRequest(id, () => unlinkProvider({ provider: 'google' }), supabase))).toBe(
      'auth_reauthRequired',
    )
  })

  it('unlinks, records it and signs the other devices out', async () => {
    const id = await account('ok', 'example.org', { email: 'ok@example.org', google: 'ok@example.org' }, 'hash')
    const { calls, supabase } = sessionClient(['email', 'google'])

    expect(await asRequest(id, confirmedUnlink('google'), supabase)).toEqual({ othersSignedOut: true })
    expect(calls).toEqual(['unlink:id-google', 'signOut:others'])
    expect(await events(id, 'identity_unlinked')).toBe(1)
  })

  it('counts an unlink whose answer was lost but whose identity is gone', async () => {
    const id = await account('lost', 'example.org', { email: 'lost@example.org', google: 'lost@example.org' }, 'h')
    const { calls, supabase } = sessionClient(['email', 'google'], { failUnlink: true })

    await asRequest(id, confirmedUnlink('google'), supabase)
    expect(calls).toEqual(['unlink:id-google', 'signOut:others'])
    expect(await events(id, 'identity_unlinked')).toBe(1)
  })

  it('records nothing when the failed unlink left the identity listed', async () => {
    const id = await account('kept', 'example.org', { email: 'kept@example.org', google: 'kept@example.org' }, 'h')
    const { calls, supabase } = sessionClient(['email', 'google'], { failUnlink: true, goneAfterFailure: false })

    expect(await commandRefusal(() => asRequest(id, confirmedUnlink('google'), supabase))).toBe(
      'auth_serviceUnavailable',
    )
    expect(calls).toEqual(['unlink:id-google'])
    expect(await events(id, 'identity_unlinked')).toBe(0)
  })

  it.each([
    ['no revocation', null, 1],
    ['a revocation for this unlink', 'identity.unlink', 0],
    ['a revocation for an account deletion', 'account.delete', 1],
  ])('records apple_revoke_skipped after an Apple unlink with %s', async (_case, revokedFor, skipped) => {
    const id = await account(
      'apple',
      'example.org',
      { apple: 'x@privaterelay.appleid.com', email: 'apple@example.org' },
      'h',
    )
    if (revokedFor != null) {
      await sql`insert into public.auth_events (auth_user_fk, kind, detail)
        values (${id}, 'apple_revoked', ${sql.json({ action: revokedFor, target: 'apple' })})`
    }
    const { supabase } = sessionClient(['apple', 'email'])

    await asRequest(id, confirmedUnlink('apple'), supabase)
    expect(await events(id, 'apple_revoke_skipped')).toBe(skipped)
  })

  it('keeps the address and its confirmation when GoTrue moves it to the remaining identity', async () => {
    const id = await account('moved', 'gmail.com', { apple: 'moved@icloud.com', google: 'moved@gmail.com' })
    const [{ email }] = await sql<{ email: string }[]>`select email from auth.users where id = ${id}`
    const { supabase } = sessionClient(['apple', 'google'], { movesAddressOf: id })

    await asRequest(id, confirmedUnlink('google'), supabase)
    expect(
      await sql`select email, email_confirmed_at is not null as confirmed from auth.users where id = ${id}`,
    ).toEqual([{ confirmed: true, email }])
  })

  it('keeps the address when the unlink answer is lost and GoTrue cannot be asked again', async () => {
    const id = await account('relist', 'gmail.com', { apple: 'relist@icloud.com', google: 'relist@gmail.com' })
    const [before] = await sql<{ email: string }[]>`select email from auth.users where id = ${id}`
    const { supabase } = sessionClient(['apple', 'google'], { failUnlink: true, movesAddressOf: id, relistFails: true })

    await commandRefusal(() => asRequest(id, confirmedUnlink('google'), supabase))
    const [after] = await sql<{ email: string }[]>`select email from auth.users where id = ${id}`
    expect(after.email).toBe(before.email)
  })

  it('leaves an address changed on another device during the unlink', async () => {
    const id = await account('changed', 'gmail.com', { apple: 'changed@icloud.com', google: 'changed@gmail.com' })
    const next = `changed-${run}@example.org`
    const { supabase } = sessionClient(['apple', 'google'], {
      afterUnlink: async () => {
        await sql`update auth.users set email = ${next} where id = ${id}`
      },
    })

    await asRequest(id, confirmedUnlink('google'), supabase)
    const [after] = await sql<{ email: string }[]>`select email from auth.users where id = ${id}`
    expect(after.email).toBe(next)
  })
})
