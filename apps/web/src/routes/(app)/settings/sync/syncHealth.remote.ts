import { query } from '$app/server'
import * as body from '$lib/infra/logging/capture/syncHealth.server'

export type { SyncHealth } from '$lib/infra/logging/capture/syncHealth'

/** The sync service's health for app admins, through the sidecar nginx exposes at `/health/sync`. */
export const syncHealth = query(body.syncHealth)
