import type { ReadAnswer } from '@grnyte/shared/markdown/unresolved'
import type { SyncStatus } from '@powersync/common'
import { isOffline } from './offline'

/**
 * What a row missing from these streams means: it does not exist once each has synced since the database opened, or offline
 * if each ever did. shortcut: back online after an offline start, the answer is on its way again until the first sync ends.
 */
export function answerOf(
  status: Pick<SyncStatus, 'connected' | 'downloadError' | 'forStream'>,
  streams: readonly string[],
  openedAt: number,
): ReadAnswer {
  const synced = streams.map((name) => status.forStream({ name, parameters: null })?.subscription)
  if (synced.every((stream) => (stream?.lastSyncedAt?.getTime() ?? 0) >= openedAt)) return 'answered'
  if (!isOffline(status)) return 'arriving'
  return synced.every((stream) => stream?.hasSynced) ? 'answered' : 'unanswered'
}
