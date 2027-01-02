import type { AbstractPowerSyncDatabase } from '@powersync/common'

type Synced = Pick<AbstractPowerSyncDatabase, 'connected' | 'requestCheckpoint'>

/** As the PWA's. */
const LIMIT_MS = 5000
const RETRY_MS = 250

/**
 * Settles once `db` holds everything the server committed before this call, or after `limit`. At once while the sync
 * is not connected, and once it no longer is: the write it follows is saved either way.
 */
export async function caughtUp(db: Synced, limit = LIMIT_MS): Promise<void> {
  const ended = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  await Promise.race([arrived(db, ended.signal), new Promise<void>((resolve) => (timer = setTimeout(resolve, limit)))])
  clearTimeout(timer)
  ended.abort()
}

async function arrived(db: Synced, signal: AbortSignal) {
  let checkpoint: Awaited<ReturnType<Synced['requestCheckpoint']>> | undefined
  while (db.connected && !signal.aborted) {
    try {
      // Kept over a failed wait: a new one each time asks for more, which a slow sync may never reach.
      checkpoint ??= await db.requestCheckpoint()
      return await checkpoint.waitForSync({ signal })
    } catch {
      // A sync error from before the write fails the wait at once, and stays until a sync completes.
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
  }
}
