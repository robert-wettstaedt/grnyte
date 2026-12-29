import { ascentDeleteQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'

/** Deletes an ascent, offline too. By its uuid, which stays when it uploads; the server refuses a number as text. */
export async function deleteAscent(
  db: AbstractPowerSyncDatabase,
  { account, uuid }: { account: string; uuid: string },
): Promise<void> {
  const row = await db.getOptional<{ id: string }>('select id from ascents where id = ?', [uuid])
  // Gone already, which is what was asked for.
  if (row == null) return
  await enqueue(db, 'ascents.delete', ascentDeleteQueue, { id: row.id }, account)
}
