import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { answerOf, type Outcome } from '#queue/queue'

/** How long an Undo of a sent write waits for its answer before it gives up. */
const ANSWER_WAIT_MS = 10 * 60_000

/** What the Undo of the queued write `writeId` goes back to: the answer's snapshot once answered, `fallback` (the
 *  device's own word, which cancels against the write) while never sent, nothing when there is nothing to undo. */
export async function undoSnapshot<T>(
  db: AbstractPowerSyncDatabase,
  writeId: string,
  fallback: T,
): Promise<T | undefined> {
  // One statement: an upload that ends between two reads stores the answer and clears the mark, so both would miss it.
  const found = await db.getOptional<{ data: null | string; status: null | Outcome['status'] }>(
    `select o.status, o.data from (select ? as id) as w left join write_outcomes o on o.id = w.id
     where o.id is not null or exists (select 1 from queued_rows where id = w.id)`,
    [writeId],
  )
  if (found == null) return fallback
  const answer = found.status == null ? await answerOf(db, writeId, ANSWER_WAIT_MS) : found
  // Refused, or applied after the server forgot the write id (no snapshot): there is nothing to bring back.
  return answer?.status === 'applied' && answer.data != null ? (JSON.parse(answer.data) as T) : undefined
}

/** Keeps the answer to `writeId` while its Undo toast is open. */
export const pinAnswer = (db: AbstractPowerSyncDatabase, writeId: string) =>
  db.execute('insert or replace into undo_pins (id, created_at) values (?, ?)', [writeId, new Date().toISOString()])

export const releaseAnswer = (db: AbstractPowerSyncDatabase, writeId: string) =>
  db.execute('delete from undo_pins where id = ?', [writeId])
