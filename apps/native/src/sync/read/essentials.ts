import type { SyncStatus } from '@powersync/common'

/** Whether the account's own rows have arrived once: before that an empty list says nothing. */
export const essentialsSynced = (status: SyncStatus) =>
  status.forStream({ name: 'essentials', parameters: null })?.subscription.hasSynced === true
