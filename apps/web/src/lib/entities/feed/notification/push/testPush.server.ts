import type * as z from '$lib/components/forms/validation/zod'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { pushSubscriptions, userSettings } from '$lib/infra/db/schema/schema'
import { authedRls } from '$lib/infra/remote/access/authed.server'
import type { MutationResult } from '$lib/infra/remote/access/mutation'
import { m } from '$lib/paraglide/messages'
import { contactLocale } from '$lib/ui/i18n/message'
import { channelFor } from '@grnyte/shared/push/channel'
import { DIGEST_TAG, type PushPayload } from '@grnyte/shared/push/payload'
import { and, eq } from 'drizzle-orm'
import type { endpointSchema } from '../model/dto'
import { liveDeviceTokens } from './device/rows.server'
import { sendDevicePush } from './device/send.server'
import { deviceCaller } from './device/tokens.server'
import { notePushFailure, sendPush } from './push.server'

/** The test notification to the calling session's row of this installation, and to no other device. */
export async function sendDeviceTestPush({ installationId }: { installationId: string }) {
  const { sessionId, userFk } = deviceCaller()
  const device = (await liveDeviceTokens([userFk])).find(
    (row) => row.installationId === installationId && row.sessionId === sessionId,
  )
  if (device == null) {
    // The app believes it is registered and no row says so: nothing else would record it.
    await notePushFailure(`test not sent: no app registration stored for user ${userFk}`, 'app')
    return { delivered: false }
  }
  const [settings] = await pinnedTx((tx) =>
    tx.select({ contactLocale: userSettings.contactLocale }).from(userSettings).where(eq(userSettings.userFk, userFk)),
  )
  return { delivered: await sendDevicePush(device, testPayload(settings?.contactLocale)) }
}

/**
 * Send one push to this device, now.
 *
 * The only practical way to debug an installed iOS PWA, where a broken subscription and a working
 * one with nothing to send look exactly alike. Deliberately synchronous and deliberately reports
 * failure, unlike the cron, which is best effort: here the failure IS the answer.
 */
// fallow-ignore-next-line complexity -- CRAP only: no suite drives a real push send
export async function sendTestPush({
  endpoint,
}: z.output<typeof endpointSchema>): Promise<MutationResult<{ delivered: boolean }>> {
  // Not an authedCommand: `sendPush` follows a moved endpoint and deletes a dead one on the
  // privileged handle, so it needs a connection of its own, and taking one while an
  // authedCommand transaction holds another out of the same pool is what deadlocks it. It cannot
  // be `afterCommit` work either, because whether the send worked IS this command's answer.
  const { rls, user } = await authedRls()

  const found = await rls(async (db) => {
    const subscription = await db.query.pushSubscriptions.findFirst({
      where: and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userFk, user.id)),
    })
    const settings = await db.query.userSettings.findFirst({
      columns: { contactLocale: true },
      where: eq(userSettings.userFk, user.id),
    })
    return { settings, subscription }
  })

  if (found.subscription == null) {
    // The device believes it is subscribed and the server holds no row for it: the one failure
    // here that no send is ever attempted for, so nothing else would record it. Named by user,
    // since there is no subscription to name and the dedupe would otherwise collapse everyone's.
    await notePushFailure(`test not sent: no subscription stored for user ${user.id}`, endpoint)
    return { data: { delivered: false } }
  }

  const delivered = await sendPush(found.subscription, testPayload(found.settings?.contactLocale))

  return { data: { delivered } }
}

/** The test notification in the person's contact language. */
function testPayload(stored: null | string | undefined): PushPayload {
  const locale = contactLocale(stored)
  return {
    body: m.push_testBody({}, { locale }),
    channel: channelFor('test'),
    pathname: '/settings',
    // The digest tag on purpose: a test replaces whatever digest is on screen rather than
    // stacking beside it, which is also the behaviour it is there to demonstrate.
    tag: DIGEST_TAG,
    title: m.push_testTitle({}, { locale }),
  }
}
