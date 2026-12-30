import type { SyncStatus } from '@powersync/common'

/** What the system says about the internet, `true` until it says otherwise. */
export const network = { reachable: true }

/**
 * Offline is a failed attempt or the system's word, not a missing connection: right after the start the first attempt
 * has not ended yet. A working connection outranks both.
 */
export const isOffline = ({ connected, downloadError }: Pick<SyncStatus, 'connected' | 'downloadError'>): boolean =>
  !connected && (downloadError != null || !network.reachable)
