import { useState } from 'react'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { useQueuedSave } from '../actions/useQueuedSave'
import { useConflicts } from '../conflict/useConflicts'

interface EditForm<Values> {
  /** The row as it is on the device now. */
  live: undefined | { pending: null | number; values: Values }
  /** The fields that differ, with the values of `seed`. */
  replaced: (seed: Values, values: Values) => Partial<Values>
  /** `was`: the fields it writes, with the values they replace. */
  save: (edit: { values: Values; was: Partial<Values> }, form: SavingForm) => Promise<Saved>
  /** What the form opened with. */
  seed: Values
}

/** What a form changes of a row, its conflicts and its save, for all its pages. */
export function useEditForm<Values extends Record<string, unknown>>({ live, replaced, save, seed }: EditForm<Values>) {
  const [changes, setChanges] = useState<Partial<Values>>({})
  const values = { ...seed, ...changes }
  const conflicts = useConflicts<Values>({
    onChange: (change) => setChanges((current) => ({ ...current, ...change })),
    seed,
    // A write of this device stands there until the server's copy replaces it.
    stored: live == null || live.pending === 1 ? undefined : live.values,
    values,
  })
  const was = { ...replaced(conflicts.seed, values), ...conflicts.asked }
  const queued = useQueuedSave(Object.keys(was).length > 0, (form) => save({ values, was }, form), conflicts.add)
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
