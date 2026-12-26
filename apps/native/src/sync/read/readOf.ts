import type { useQuery } from '@powersync/react'
import type { Read } from './missing'

type Result = ReturnType<typeof useQuery>

/** Whether a watched query has answered as it stands now. Once it has changed, it still holds what the older one gave. */
export function readOf({ error, fetchReason, isLoading }: Pick<Result, 'error' | 'fetchReason' | 'isLoading'>): Read {
  const settled = !isLoading && fetchReason !== 'settings-changed'
  return { answered: settled && error == null, failed: settled && error != null }
}
