import { useStatus } from '@powersync/react'

/** Whether a stream has arrived on this device, now or in an earlier run. */
export const useSynced = (name: string) =>
  useStatus().forStream({ name, parameters: null })?.subscription.hasSynced === true
