import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { devicePushTokens } from '$lib/infra/db/connection/serverOnly'
import { pushSubscriptions, type PushSubscription } from '$lib/infra/db/schema/schema'
import type { PushChannel } from '@grnyte/shared/push/channel'
import type { PushPayload } from '@grnyte/shared/push/payload'
import { inArray, or, sql, type AnyColumn, type SQL } from 'drizzle-orm'
import { isApnsConfigured } from './device/apns.server'
import { isFcmConfigured } from './device/fcm.server'
import { liveDeviceTokens, sessionLive, type DevicePushToken } from './device/rows.server'
import { sendDevicePush } from './device/send.server'
import { isWebPushConfigured, sendPush } from './push.server'

/** The rows a batch of people can be reached on: read once per run, not once per recipient. */
export interface PushRecipients {
  devices: readonly DevicePushToken[]
  subscriptions: readonly PushSubscription[]
}

/** Whether each transport holds its secret. A sender skips its rows while its own is unset. */
export type PushTransports = Record<'webpush' | DevicePushToken['transport'], boolean>

export const anyTransport = (transports: PushTransports) => Object.values(transports).some(Boolean)

export const pushTransports = (): PushTransports => ({
  apns: isApnsConfigured(),
  fcm: isFcmConfigured(),
  webpush: isWebPushConfigured(),
})

/**
 * One payload to every browser and app installation of one person. Delivered means at least one
 * took it, which is what a caller falls back to mail on: the others are dead or unreachable.
 */
export async function deliver(
  recipients: PushRecipients,
  userFk: number,
  payload: PushPayload & { channel: PushChannel },
): Promise<boolean> {
  const results = await Promise.all([
    ...recipients.subscriptions.filter((row) => row.userFk === userFk).map((row) => sendPush(row, payload)),
    ...recipients.devices.filter((row) => row.userFk === userFk).map((row) => sendDevicePush(row, payload)),
  ])
  return results.some(Boolean)
}

/**
 * Whether the person in `userFk` has a row on a transport whose secret is set (`configured`) or
 * unset. An installation whose session ended is no row: the cron deletes those.
 */
export function hasRowOn(userFk: AnyColumn, transports: PushTransports, configured: boolean): SQL {
  const { webpush, ...devices } = transports
  const device = Object.entries(devices).flatMap(([transport, set]) =>
    set === configured ? [transport as DevicePushToken['transport']] : [],
  )
  const browser = sql`exists (select 1 from ${pushSubscriptions} where ${pushSubscriptions.userFk} = ${userFk})`
  const installation = sql`exists (select 1 from ${devicePushTokens}
    where ${devicePushTokens.userFk} = ${userFk} and ${inArray(devicePushTokens.transport, device)} and ${sessionLive})`
  return or(webpush === configured ? browser : undefined, device.length > 0 ? installation : undefined) ?? sql`false`
}

/** These people's web subscriptions and app installations on the transports that can send; an installation whose session ended is deleted first. */
export async function recipientsFor(userFks: readonly number[]): Promise<PushRecipients> {
  const ids = [...new Set(userFks)]
  if (ids.length === 0) return { devices: [], subscriptions: [] }
  // Only rows on a transport that can send: a sender asked to send without its secret records a failure.
  const transports = pushTransports()
  const subscriptions = transports.webpush
    ? await pinnedTx((tx) => tx.query.pushSubscriptions.findMany({ where: inArray(pushSubscriptions.userFk, ids) }))
    : []
  const devices = await liveDeviceTokens(ids)
  return { devices: devices.filter((row) => transports[row.transport]), subscriptions }
}
