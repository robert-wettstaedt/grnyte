import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { devicePushTokens } from '$lib/infra/db/connection/serverOnly'
import type * as schema from '$lib/infra/db/schema/schema'
import { and, eq, inArray, sql } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'

/** The send side of `device_push_tokens`. Free of the request imports of `tokens.server.ts`, which a sender must not pull in. */
export type DevicePushToken = typeof devicePushTokens.$inferSelect

/** Whether GoTrue still holds the session a row was registered under. */
export const sessionLive = sql`exists (select 1 from auth.sessions s
  where s.id = ${devicePushTokens.sessionId} and s.user_id = ${devicePushTokens.authUserFk})`

/** Deletes the row of a token its push service calls dead, unless the installation registered a new one into it since the read. */
export const deleteDeadToken = (device: Pick<DevicePushToken, 'id' | 'token'>) =>
  pinnedTx((tx) =>
    tx
      .delete(devicePushTokens)
      .where(and(eq(devicePushTokens.id, device.id), eq(devicePushTokens.token, device.token))),
  )

/** Whether the person has an installation that can still be sent to. */
export async function hasLiveInstallation(db: PostgresJsDatabase<typeof schema>, userFk: number): Promise<boolean> {
  const rows = await db
    .select({ id: devicePushTokens.id })
    .from(devicePushTokens)
    .where(and(eq(devicePushTokens.userFk, userFk), sessionLive))
    .limit(1)
  return rows.length > 0
}

/**
 * These people's app installations, after deleting the rows whose session GoTrue no longer holds.
 * That covers every way a session ends, also the ones GoTrue makes without grnyte.
 */
export function liveDeviceTokens(userFks: readonly number[]): Promise<DevicePushToken[]> {
  if (userFks.length === 0) return Promise.resolve([])
  const theirs = inArray(devicePushTokens.userFk, [...userFks])
  return pinnedTx(async (tx) => {
    await tx.delete(devicePushTokens).where(and(theirs, sql`not ${sessionLive}`))
    return tx.select().from(devicePushTokens).where(theirs)
  })
}

/** Deletes every installation whose session ended. The cron runs it, so such a row outlives its session by one run at most. */
export const deleteEndedInstallations = () =>
  pinnedTx((tx) => tx.delete(devicePushTokens).where(sql`not ${sessionLive}`))
