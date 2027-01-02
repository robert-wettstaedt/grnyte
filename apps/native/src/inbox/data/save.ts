import { markReadQueue } from '@grnyte/shared/entities/feed/notification/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'

/** Marks the inbox read up to `upTo` (epoch ms), offline too: the count drops at once, the server hears it later. */
export const markInboxRead = (db: AbstractPowerSyncDatabase, account: string, upTo: number): Promise<unknown> =>
  enqueue(db, 'notifications.markRead', markReadQueue, { upTo }, account)
