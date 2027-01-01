import { namesRow, type SubjectTable } from '@grnyte/shared/queue/keys'
import { queuedSubjects, refusedSubjects } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { AbstractPowerSyncDatabase } from '@powersync/common'

interface Row {
  id: string
  nid: number
  pending: null | number
}

/** Whether the row still holds a refused value and the server's copy is on its way: `pending`, refused, and no write of it
 *  queued. */
export async function awaitsServer(
  db: AbstractPowerSyncDatabase,
  table: SubjectTable,
  { id, nid, pending }: Row,
  online: boolean,
): Promise<boolean> {
  if (!online || pending !== 1) return false
  // In this order: a refusal is stored before its write leaves the queue.
  if (namesRow(await queuedSubjects(db, nativeQueueable), table, nid, id)) return false
  return namesRow(await refusedSubjects(db), table, nid, id)
}
