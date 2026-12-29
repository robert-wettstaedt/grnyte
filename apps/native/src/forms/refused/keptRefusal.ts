import { replaceRefusal, requeueGroup, settle, type Refusal } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import { readRefusals } from '@grnyte/shared/queue/refusals'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Saved, SavingForm } from '../actions/saveQueued'

/** The refusal of a `name` write that a form opens, while it is kept. */
export async function keptRefusal(
  db: AbstractPowerSyncDatabase,
  id: string,
  name: string,
): Promise<Refusal | undefined> {
  return (await readRefusals(db, nativeQueueable)).find((refusal) => refusal.id === id && refusal.name === name)
}

/** Saves the form that `refusal` was opened in. Its notice then goes, unless the form shows a new refusal and can still be left. */
export async function saveAgain(
  db: AbstractPowerSyncDatabase,
  {
    account,
    refusal: { dependents, id, writes },
  }: { account: string; refusal: Pick<Refusal, 'dependents' | 'id' | 'writes'> },
  save: (form: SavingForm) => Promise<Saved>,
  form: SavingForm,
): Promise<Saved> {
  let next: string | undefined
  // As the save found it: asked again, a form closed in between would lose both refusals.
  let open = true
  const saved = await save({
    isOpen: () => (open = form.isOpen()),
    onStored: (write) => {
      next = write
      form.onStored(write)
    },
  })
  const refused = 'refusal' in saved
  if (refused && open) return saved
  try {
    // An edit refused under it since the form opened is in neither the form nor the new write.
    if (dependents == null) await settle(db, id, writes)
    // Out of the queue already: sent on their own, the writes that waited would each be refused as not found.
    else if (refused && next != null) await replaceRefusal(db, id, next)
    else await requeueGroup(db, id, nativeQueueable, account)
  } catch (cause) {
    // The save itself is stored, and the notice still stands.
    console.error('[form] refusal kept', cause)
  }
  return saved
}
