import type { SyncStatus } from '@powersync/common'

/** Offline is a failed attempt, not a missing connection: right after the start the first one has not ended yet. */
export const isOffline = ({ connected, downloadError }: Pick<SyncStatus, 'connected' | 'downloadError'>): boolean =>
  !connected && downloadError != null
