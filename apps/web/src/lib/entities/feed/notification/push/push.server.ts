import { env as privateEnv } from '$env/dynamic/private'
import { env as publicEnv } from '$env/dynamic/public'
import { PUBLIC_TOPO_EMAIL } from '$env/static/public'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import * as schema from '$lib/infra/db/schema/schema'
import { pushSubscriptions } from '$lib/infra/db/schema/schema'
import { stringifyError } from '$lib/infra/logging/capture/stringify'
import { logServerFailure } from '$lib/infra/logging/failure.server'
import type { PushPayload } from '@grnyte/shared/push/payload'
import { eq } from 'drizzle-orm'
import webpush from 'web-push'

/**
 * Web Push delivery: the one place that talks to a browser's push service, and that knows what a
 * failure from it means about the subscription that caused it.
 *
 * Every send goes through {@link sendPush}, so the two lifecycle rules (a moved endpoint is
 * followed, a dead one is deleted) cannot be forgotten at a call site.
 */

let configured = false

/** Once per process: an unconfigured deployment fails every send, and the cron would write a row
 *  per device per run. */
let notedUnconfigured = false

/** Whether Web Push can be sent: the VAPID pair is set. The app's transports answer for themselves. */
export function isWebPushConfigured(): boolean {
  return configure()
}

/**
 * Record why a send failed, where an admin can read it afterwards.
 *
 * `delivered: false` names no cause, and the cron has no screen to print one to, so without this
 * every silent branch here is indistinguishable from a device that simply showed nothing. Only the
 * endpoint's ORIGIN is stored: the full URL is a capability, and the push service is the part worth
 * knowing. Routine lifecycle (a moved or dead subscription) is not recorded, being expected.
 *
 * `deviceFk` is the subscription row, and it is what keeps two dead devices from reading as one:
 * the recorder drops a message identical to one already stored today.
 */
export async function notePushFailure(reason: string, endpoint: string, deviceFk?: number): Promise<void> {
  const service = URL.canParse(endpoint) ? new URL(endpoint).origin : 'unknown'
  const device = deviceFk == null ? '' : ` device ${deviceFk}`

  await logServerFailure('push', `${reason} (${service}${device})`)
}

/**
 * Send one payload to one device, and act on what the push service says about it.
 *
 * - **301** the subscription moved: follow it, or the device stops receiving everything.
 * - **403 / 404 / 410** the subscription is dead: delete it, or every future send retries a
 *   corpse. 403 is the one that matters after a VAPID rotation, where the subscription still
 *   exists at the push service but was signed with a key we no longer hold; the client re-creates
 *   it against the current key, and leaving the stale row would keep failing beside it.
 * - anything else is transient (or ours), so the row is left alone and the send is lost.
 *   A push is not worth a retry queue: the next digest restates the same thing.
 *
 * Returns whether the payload was accepted, so a caller can decide whether to stamp a watermark.
 */
export async function sendPush(
  subscription: Pick<schema.PushSubscription, 'auth' | 'endpoint' | 'expirationTime' | 'id' | 'p256dh'>,
  payload: PushPayload,
): Promise<boolean> {
  if (!configure()) {
    if (!notedUnconfigured) {
      notedUnconfigured = true
      await notePushFailure('not sent: no VAPID pair configured', subscription.endpoint)
    }
    return false
  }

  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        expirationTime: subscription.expirationTime,
        keys: { auth: subscription.auth, p256dh: subscription.p256dh },
      },
      JSON.stringify(payload),
    )
    return true
  } catch (exception) {
    if (!(exception instanceof webpush.WebPushError)) {
      console.error('[push] send failed', exception)
      await notePushFailure(`send failed: ${stringifyError(exception)}`, subscription.endpoint, subscription.id)
      return false
    }

    if (exception.statusCode === 301) {
      await pinnedTx((tx) =>
        tx
          .update(pushSubscriptions)
          .set({ endpoint: exception.endpoint })
          .where(eq(pushSubscriptions.id, subscription.id)),
      )
    } else if (exception.statusCode === 403 || exception.statusCode === 404 || exception.statusCode === 410) {
      await pinnedTx((tx) => tx.delete(pushSubscriptions).where(eq(pushSubscriptions.id, subscription.id)))
    } else {
      console.error('[push] send rejected', exception.statusCode, exception.body)
      await notePushFailure(
        `send rejected ${exception.statusCode}: ${exception.body}`,
        subscription.endpoint,
        subscription.id,
      )
    }

    return false
  }
}

/**
 * Lazily, and only once.
 *
 * Through `$env/dynamic/*` rather than the static imports every other secret uses, because this
 * pair is the one that is legitimately allowed to be absent: a self-hoster who does not want push
 * does not set it, and a static import would refuse to build instead. `isWebPushConfigured`
 * is what every caller branches on.
 */
function configure(): boolean {
  if (configured) {
    return true
  }

  const publicKey = publicEnv.PUBLIC_VAPID_KEY ?? ''
  const privateKey = privateEnv.PRIVATE_VAPID_KEY ?? ''

  if (publicKey.length === 0 || privateKey.length === 0) {
    return false
  }

  try {
    webpush.setVapidDetails(`mailto:${PUBLIC_TOPO_EMAIL}`, publicKey, privateKey)
  } catch (exception) {
    // A malformed pair is no pair: thrown on, it would stop the cron's mail and app pushes with it.
    console.error('[push] VAPID pair refused', stringifyError(exception))
    return false
  }
  configured = true
  return true
}
