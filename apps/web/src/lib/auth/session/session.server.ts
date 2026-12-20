import { resolve } from '$app/paths'
import { getRequestEvent } from '$app/server'
import { isSameOriginPath, type VerifiedClaims } from '$lib/auth/session'
import { formError } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import { db } from '$lib/infra/db/connection/db.server'
import { error, redirect } from '@sveltejs/kit'
import { sql } from 'drizzle-orm'
import { gotrueRefusal } from '../codes/mail.server'
import { supabaseAuthServerAs, type AuthServerAs } from './authServer.server'

type Reader = Pick<typeof db, 'execute'>

/** GoTrue as the signed-in caller, the one user-scoped client on both transports. */
export function callerAuthServer(): AuthServerAs {
  const event = getRequestEvent()
  if (event.locals.verifiedToken == null) error(401, formError('auth_notSignedIn'))
  return supabaseAuthServerAs(event, event.locals.verifiedToken)
}

/** Live while GoTrue still holds the session row; no age limit. A failed read throws, never `false`. */
export async function isSessionLive(handle: Reader, claims: { session_id?: string; sub: string }): Promise<boolean> {
  if (claims.session_id == null) return false
  const rows = await handle.execute(
    sql`select 1 from auth.sessions where id = ${claims.session_id} and user_id = ${claims.sub}`,
  )
  return rows.length > 0
}

/**
 * The gate for writes and account actions: a revoked session is refused `auth_sessionEnded` (its
 * cookies cleared); an outage or a failed read is a 503 that signs nothing out.
 */
export async function requireLiveSession(): Promise<VerifiedClaims> {
  const { backendUnavailable, claims, supabase } = getRequestEvent().locals
  if (backendUnavailable) error(503, formError('auth_serviceUnavailable'))
  if (claims == null) error(401, formError('auth_notSignedIn'))

  let live: boolean
  try {
    live = await isSessionLive(db, claims)
  } catch (cause) {
    console.error('[session] liveness read failed', cause)
    error(503, formError('auth_serviceUnavailable'))
  }
  if (!live) {
    await supabase.auth.signOut({ scope: 'local' })
    error(401, formError('auth_sessionEnded'))
  }
  return claims
}

/** The caller's own signed-in devices, most recently active first. Never the IP or the user agent. */
export async function signedInDevices() {
  const { session_id: current, sub } = await requireLiveSession()
  // GoTrue v2.197.0 has both `refreshed_at` (timestamp, UTC) and `updated_at`.
  const rows = await db.execute<{ activeAt: Date; id: string; signedInAt: Date }>(sql`
    select id, created_at as "signedInAt",
      coalesce(refreshed_at at time zone 'UTC', updated_at, created_at) as "activeAt"
    from auth.sessions where user_id = ${sub} order by 3 desc`)
  return rows.map(({ activeAt, id, signedInAt }) => ({ activeAt, current: id === current, id, signedInAt }))
}

/**
 * A same-origin path to come back to after signing out. Validated rather than trusted: this value
 * arrives in a form body, and an unchecked one turns this into an open redirect. See
 * {@link isSameOriginPath} for why that check is not a `startsWith`.
 */
const returnPath = z._default(
  z.string().check(z.refine(isSameOriginPath, 'must be a same-origin path')),
  resolve('/(landing)/auth'),
)

export const signOutSchema = z.object({ redirectTo: returnPath })

/**
 * Sign out and land on `redirectTo`.
 *
 * Server-side, so the landing group does not have to ship a Supabase client for one button, and
 * shared because two screens need it for the same reason: the person reading them is signed in as
 * the wrong account. The invitation screen comes back to its own token URL (without that the
 * invitee lands on a tokenless page reading as invalid); the region-create screen has no chrome
 * of its own, so this is its only way out.
 */
export async function signOut({ redirectTo }: z.output<typeof signOutSchema>) {
  const {
    locals: { supabase },
  } = getRequestEvent()

  // ponytail: this path cannot release the browser's push subscription (it is a server form, and
  // the endpoint only exists client-side). The next sign-in on this browser takes the row over,
  // which is what `subscribeToPush`'s endpoint delete is for. Upgrade = make this a client action
  // if a shared-device leak is ever reported.
  await supabase.auth.signOut()

  redirect(303, redirectTo)
}

export const signOutDeviceSchema = z.object({ id: z.uuid() })

/** Ends one of the caller's other sessions; another account's or the calling one is never touched. */
export async function signOutDevice({ id }: { id: string }) {
  const { session_id: current, sub } = await requireLiveSession()
  if (id === current) error(400, { message: formError('form_noPermission') })
  await db.execute(sql`delete from auth.sessions where id = ${id} and user_id = ${sub} and id <> ${current ?? null}`)
}

/** Ends every other session of the account. No re-authentication: GoTrue lets any live session do this. */
export async function signOutOthers() {
  await requireLiveSession()
  const { error: signOutError } = await callerAuthServer().signOut({ scope: 'others' })
  // `refuseCommand`'s shape; importing it would close a cycle with `authed.server`.
  if (signOutError != null) error(400, { message: await gotrueRefusal(signOutError, 'logout') })
}
