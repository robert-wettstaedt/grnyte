import { getRequestEvent } from '$app/server'
import { appBundleIds } from '$lib/auth/app/contract/appIds.server'
import { APP_ERROR_CODES, type V1 } from '$lib/auth/app/contract/v1'
import { sessionCaller } from '$lib/auth/reauth/reauth.server'
import type * as z from '$lib/components/forms/validation/zod'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { devicePushTokens } from '$lib/infra/db/connection/serverOnly'
import { pushSubscriptions } from '$lib/infra/db/schema/schema'
import { refuseCommand, requireAuthed } from '$lib/infra/remote/access/authed.server'
import { error } from '@sveltejs/kit'
import { and, eq, ne, or } from 'drizzle-orm'
import { startDigestsNow } from '../delivery.server'
import { hasLiveInstallation } from './rows.server'

const INVALID = APP_ERROR_CODES.invalidRequest

/** The caller and the session its Bearer names; the hook has already checked that session live. */
export function deviceCaller() {
  const { authUserId, sessionId } = sessionCaller()
  return { authUserFk: authUserId, sessionId, userFk: requireAuthed().user.id }
}

/**
 * Stores the installation's row for the caller. A row another installation holds for the same token
 * or the same session goes first: the token moves to this account, and a session holds one row.
 */
export async function registerDevice(input: z.output<(typeof V1)['push/register']['request']>): Promise<void> {
  const caller = deviceCaller()
  if (!appBundleIds().includes(input.bundleId)) refuseCommand(INVALID, 'bundleId')
  if (input.transport === 'apns' && input.apnsEnvironment == null) refuseCommand(INVALID, 'apnsEnvironment')

  const { appVersion, bundleId, installationId, platform, token, transport } = input
  // Null off APNs, whatever the app sent.
  const apnsEnvironment = transport === 'apns' ? (input.apnsEnvironment ?? null) : null
  await pinnedTx(async (tx) => {
    // An installation whose session ended does not count: its digests stopped with the session.
    const first =
      !(await hasLiveInstallation(tx, caller.userFk)) &&
      (
        await tx
          .select({ id: pushSubscriptions.id })
          .from(pushSubscriptions)
          .where(eq(pushSubscriptions.userFk, caller.userFk))
          .limit(1)
      ).length === 0
    await tx
      .delete(devicePushTokens)
      .where(
        and(
          ne(devicePushTokens.installationId, installationId),
          or(eq(devicePushTokens.token, token), eq(devicePushTokens.sessionId, caller.sessionId)),
        ),
      )
    await tx
      .insert(devicePushTokens)
      .values({
        apnsEnvironment,
        appVersion,
        authUserFk: caller.authUserFk,
        bundleId,
        installationId,
        platform,
        sessionId: caller.sessionId,
        token,
        transport,
        userFk: caller.userFk,
      })
      .onConflictDoUpdate({
        set: {
          apnsEnvironment,
          appVersion,
          authUserFk: caller.authUserFk,
          bundleId,
          platform,
          sessionId: caller.sessionId,
          token,
          transport,
          userFk: caller.userFk,
        },
        target: devicePushTokens.installationId,
      })
    if (first) await startDigestsNow(tx, { authUserFk: caller.authUserFk, id: caller.userFk })
  })
}

/** By the token itself, signed in or not (an offline sign-out catches up later); else the calling session's row. */
export async function unregisterDevice({ token }: { token?: string }): Promise<void> {
  const { locals, request } = getRequestEvent()
  const { claims } = locals
  if (token != null) {
    await pinnedTx((tx) => tx.delete(devicePushTokens).where(eq(devicePushTokens.token, token)))
    return
  }
  const sessionId = claims?.session_id
  if (claims == null || sessionId == null) {
    // A Bearer that no longer verifies is a session to refresh, not a malformed request.
    if (request.headers.has('authorization')) error(401)
    return refuseCommand(INVALID, 'token')
  }
  await pinnedTx((tx) =>
    tx
      .delete(devicePushTokens)
      .where(and(eq(devicePushTokens.sessionId, sessionId), eq(devicePushTokens.authUserFk, claims.sub))),
  )
}
