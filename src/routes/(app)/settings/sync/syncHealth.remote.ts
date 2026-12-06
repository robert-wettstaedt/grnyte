import { query } from '$app/server'
import * as body from '$lib/logging/syncHealth.server'

export type { SyncHealth } from '$lib/logging/syncHealth'

/** The sync service's health for app admins, through the sidecar nginx exposes at `/health/sync`. */
export const syncHealth = query(body.syncHealth)
