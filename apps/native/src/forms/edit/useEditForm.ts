import { useState } from 'react'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { useQueuedSave } from '../actions/useQueuedSave'
import { useConflicts } from '../conflict/useConflicts'
import type { Restored } from '../refused/restored'

interface EditForm<Values> {
  /** The row as it is on the device now. */
  live: undefined | { pending: null | number; values: Values }
  /** A refused edit that the form opens with; its `seed` goes before the form's. Read before the fields show. */
  refused?: Restored<Values>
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
  const opened = refused ?? { choices: [], seed, values: seed }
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
  const changed = refused == null ? was : replaced(refused.values, values)
  const queued = useQueuedSave(Object.keys(changed).length > 0, (form) => save({ values, was }, form), conflicts.add)
  return {
    ...queued,
    conflicts: conflicts.fields,
    onChange: conflicts.onChange,
    /** The values that the next save replaces. */
    seed: conflicts.seed,
    subtitle: conflicts.subtitle,
    values,
  }
}
