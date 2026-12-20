import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { appVersions } from '$lib/infra/db/schema/schema'
import { logServerFailure } from '$lib/infra/logging/failure.server'

const TTL_MS = 60_000

let cached: undefined | { at: number; required: null | string }

/** The native app's required version, read at most once a minute: raise it before deploying what it guards.
 *  A failed read keeps the last value (none at first) for another minute: a lever, never a gate. */
export async function requiredVersion(): Promise<null | string> {
  if (cached != null && Date.now() - cached.at < TTL_MS) return cached.required
  try {
    const [row] = await pinnedTx((tx) => tx.select({ required: appVersions.required }).from(appVersions))
    cached = { at: Date.now(), required: row?.required ?? null }
  } catch (cause) {
    cached = { at: Date.now(), required: cached?.required ?? null }
    void logServerFailure('app', `required version unread: ${String(cause)}`)
  }
  return cached?.required ?? null
}
