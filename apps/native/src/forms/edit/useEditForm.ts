import { usePowerSync } from '@powersync/react'
import { useState } from 'react'
import { useSignedIn } from '../../sync/collections'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { useQueuedSave } from '../actions/useQueuedSave'
import { useConflicts } from '../conflict/useConflicts'
import { saveAgain } from '../refused/keptRefusal'
import { useReopened } from '../refused/useReopened'
import type { Refused } from '../refused/withRefused'

interface EditForm<Values> {
  /** The row as it is on the device now. */
  live: undefined | { pending: null | number; values: Values }
  /** The row's refused edit, from `withRefused`: the form opens with it, says why, and clears its notice with the save. */
  refused: Refused<Values> | undefined
  /** The fields that differ, with the values of `seed`. */
  replaced: (seed: Values, values: Values) => Partial<Values>
  /** `was`: the fields it writes, with the values they replace. */
  save: (edit: { values: Values; was: Partial<Values> }, form: SavingForm) => Promise<Saved>
  /** What the form opened with. */
  seed: Values
}

/** What a form changes of a row, its conflicts and its save, for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no hook runner; its rules have tests, checked on devices
export function useEditForm<Values extends Record<string, unknown>>({
  live,
  refused,
  replaced,
  save,
  seed,
}: EditForm<Values>) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const opened = refused?.form ?? { choices: [], seed, values: seed }
  const [changes, setChanges] = useState<Partial<Values>>({})
  const values = { ...opened.values, ...changes }
  const conflicts = useConflicts<Values>({
    onChange: (change) => setChanges((current) => ({ ...current, ...change })),
    opened: opened.choices,
    seed: opened.seed,
    // A write of this device stands there until the server's copy replaces it.
    stored: live == null || live.pending === 1 ? undefined : live.values,
    values,
  })
  const was = { ...replaced(conflicts.seed, values), ...conflicts.asked }
  // A refused edit is kept: leaving loses only what was changed since.
  const changed = refused == null ? was : replaced(refused.form.values, values)
  const queued = useQueuedSave(
    Object.keys(changed).length > 0,
    (form) => saveAgain(db, { account, refusal: refused?.refusal }, (saving) => save({ values, was }, saving), form),
    conflicts.add,
  )
  const reopened = useReopened(queued, refused?.reason)
  return {
    ...queued,
    ...reopened,
    conflicts: conflicts.fields,
    onChange: conflicts.onChange,
    /** The values that the next save replaces. */
    seed: conflicts.seed,
    // Both: a field can have changed since an edit that was refused for another reason.
    subtitle: [reopened.subtitle, conflicts.subtitle].filter((line) => line != null).join('\n') || undefined,
    values,
  }
}
