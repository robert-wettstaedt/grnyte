import { subjectKey, type SubjectTable } from '@grnyte/shared/queue/keys'
import { queuedIntents } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { AbstractPowerSyncDatabase } from '@powersync/common'

interface Row {
  id: string
  nid: number
  pending: null | number
}

/** Whether the row still holds a refused value and the server's copy is on its way: `pending`, with no write of it queued. */
export async function awaitsServer(
  db: AbstractPowerSyncDatabase,
  table: SubjectTable,
  { id, nid, pending }: Row,
  online: boolean,
): Promise<boolean> {
  if (!online || pending !== 1) return false
  // A create names its row by the uuid alone.
  const own = [subjectKey(table, nid), subjectKey(table, id), id]
  const queued = (await queuedIntents(db)).flatMap((intent) => {
    const entry = nativeQueueable[intent.name]
    const args = JSON.parse(intent.args) as never
    return [entry?.subject?.(args), entry?.creates?.(args)]
  })
  return !queued.some((name) => name != null && own.includes(name))
}
