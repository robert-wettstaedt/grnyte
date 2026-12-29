import { parseConflicts } from '@grnyte/shared/forms/conflicts'
import { answerOf, enqueue, settleShown, type Conflict, type QueueEntry } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Refusal } from '../../auth/api'
import { reason } from '../../sync/refusal'

/** As the PWA's. */
const ANSWER_WAIT_MS = 10_000

/** `waiting`: stored on this device, without the server's answer yet. `conflicts`: the fields someone else changed first. */
export type Saved = { conflicts?: Conflict[]; refusal: Refusal } | { waiting: boolean }

/** The form that saves. `onStored`: write `id` is on this device, so leaving loses nothing from now on. */
export interface SavingForm {
  isOpen: () => boolean
  onStored: (id: string) => void
}

/**
 * Saves a form through the device's queue. With a connection it waits a moment for the server, so that a refusal
 * shows on the form. Once the form is no longer open, a refusal is left for `RefusalNotices`.
 */
export async function saveQueued<Args>(
  db: AbstractPowerSyncDatabase,
  { account, args, entry, name }: { account: string; args: Args; entry: QueueEntry<Args>; name: string },
  form: SavingForm,
  wait = ANSWER_WAIT_MS,
): Promise<Saved> {
  const id = await enqueue(db, name, entry, args, account)
  form.onStored(id)
  // Offline is a failed attempt, not a missing connection: after a return to the app the sync connects anew.
  const online = db.connected || db.currentStatus.downloadError == null
  const answer = online ? await answerOf(db, id, wait) : undefined
  if (answer == null) return { waiting: true }
  const refused = answer.status === 'refused'
  // Not awaited: a form that is closed meanwhile would lose the refusal.
  if (!refused || form.isOpen())
    void settleShown(db, id, entry, args).catch((cause: unknown) => console.error('[form] answer kept', cause))
  if (!refused) return { waiting: false }
  return {
    conflicts: parseConflicts(answer.conflicts),
    refusal: { code: 'refused', field: answer.field ?? undefined, message: reason(answer.message ?? null) },
  }
}
