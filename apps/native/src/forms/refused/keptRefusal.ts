import { replaceRefusal, requeueGroup, settle, type Refusal } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import { readRefusals } from '@grnyte/shared/queue/refusals'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { discarded } from './discarded'

/** The refused edit of `row` that its form opens: the one with `id`, else the first. By the write's own args: what it was about can be off the device. */
export async function keptEdit(
  db: AbstractPowerSyncDatabase,
  name: string,
  row: { id: string; nid: number },
  id: string | undefined,
): Promise<Refusal | undefined> {
  // An edit of a row made offline names its uuid.
  const refs = [row.id, String(row.nid)]
  const edits = (await readRefusals(db, nativeQueueable)).filter(
    (refusal) =>
      refusal.name === name &&
      refs.includes(String((JSON.parse(refusal.args) as { id?: number | string }).id)) &&
      !discarded.ids().includes(refusal.id),
  )
  return edits.find((edit) => edit.id === id) ?? edits[0]
}

/** The refusal of a `name` write that a form opens, while it is kept. */
export async function keptRefusal(
  db: AbstractPowerSyncDatabase,
  id: string,
  name: string,
): Promise<Refusal | undefined> {
  if (discarded.ids().includes(id)) return undefined
  return (await readRefusals(db, nativeQueueable)).find((refusal) => refusal.id === id && refusal.name === name)
}

/** Saves the form that `refusal` was opened in. Its notice then goes, unless the form shows a new refusal and can still be left. Without a refusal it only saves. */
export async function saveAgain(
  db: AbstractPowerSyncDatabase,
  { account, refusal }: { account: string; refusal: Pick<Refusal, 'dependents' | 'id' | 'writes'> | undefined },
  save: (form: SavingForm) => Promise<Saved>,
  form: SavingForm,
): Promise<Saved> {
  if (refusal == null) return save(form)
  const { dependents, id, writes } = refusal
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
