import { getRequestEvent } from '$app/server'
import { env } from '$env/dynamic/private'
import { env as publicEnv } from '$env/dynamic/public'
import { requireLiveSession } from '$lib/auth/session/session.server'
import { syncHealthSchema, type SyncHealth } from '$lib/infra/logging/capture/syncHealth'
import { requireAppAdmin } from '$lib/infra/remote/access/require.server'

const UNREACHABLE: SyncHealth = { reasons: ['unreachable'], status: 'unreachable' }

/** The sync service's health for app admins, through the sidecar nginx exposes at `/health/sync`. */
export async function syncHealth(): Promise<SyncHealth> {
  requireAppAdmin(getRequestEvent().locals.userPermissions)
  await requireLiveSession()

  const url = env.SYNC_HEALTH_URL || `${publicEnv.PUBLIC_POWERSYNC_URL}/health/sync`
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) })
    // 200 and 503 both carry the sidecar's verdict; anything else (nginx's 502, a 404) did not reach it.
    if (response.status === 200 || response.status === 503) {
      const parsed = syncHealthSchema.safeParse(await response.json())
      if (parsed.success) return parsed.data
    }
  } catch {
    // Refused, timed out or not JSON.
  }
  return UNREACHABLE
}
