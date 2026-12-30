import { createClient } from '@supabase/supabase-js'
import { authFetch } from './authFetch'
import { STORAGE_KEY, type KeyValueStore } from './session'

/** The auth client over the encrypted session store. Subscribe to it in the same step: its start-up renewal may end the session. */
export function createAuth({
  fetch,
  key,
  storage,
  url,
}: {
  fetch: typeof globalThis.fetch
  key: string
  storage: KeyValueStore
  url: string
}) {
  return createClient(url, key, {
    auth: { detectSessionInUrl: false, storage, storageKey: STORAGE_KEY },
    global: { fetch: authFetch(fetch) },
  }).auth
}

/**
 * Lets the next read of an expired session renew it. The client otherwise answers with the last failure for a minute,
 * and one from before the network came back says nothing about now. It has no public way to do this.
 */
export async function forgetFailedRenewal(auth: ReturnType<typeof createAuth>) {
  // One that still runs would fail afterwards, and count as well.
  await auth['refreshingDeferred']?.promise.then(undefined, () => undefined)
  auth['lastRefreshFailure'] = null
}
