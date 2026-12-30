import type { Lists } from '@grnyte/shared/forms/takeOver'
import { usePowerSync } from '@powersync/react'
import { useState } from 'react'
import { useSignedIn } from '../../../sync/collections'
import type { Saved, SavingForm } from '../../actions/saveQueued'
import { useQueuedSave } from '../../actions/useQueuedSave'
import { useConflicts } from '../../conflict/useConflicts'
import { saveAgain } from '../../refused/keptRefusal'
import { useReopened } from '../../refused/useReopened'
import type { Refused } from '../../refused/withRefused'
import { useEnteringFields } from './entering'
import { take, type Taken, type Versions } from './taken'
import { useRested } from './useRested'

interface EditForm<Values> {
  lists?: Lists<Values>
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

/** What a form changes of a row, its conflicts and its save, for all its pages. After a conflict it takes over what others changed. */
// fallow-ignore-next-line complexity -- CRAP only: no hook runner; its rules have tests, checked on devices
export function useEditForm<Values extends Record<string, unknown>>({
  lists,
  live,
  refused,
  replaced,
  save,
  seed,
}: EditForm<Values>) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const form = refused?.form ?? { choices: [], seed, values: seed }
  // The row and its refused edit arrive after the first render.
  const [own, setOwn] = useState<Taken<Values>>()
  const taken = own ?? { counts: {}, opened: form.values, seed: form.seed }
  const [changes, setChanges] = useState<Partial<Values>>({})
  const change = (more: Partial<Values>) => setChanges((current) => ({ ...current, ...more }))
  const values = { ...taken.opened, ...changes }
  // A write of this device stands there until the server's copy replaces it.
  const stored = live == null || live.pending === 1 ? undefined : live.values
  const conflicts = useConflicts<Values>({
    onChange: change,
    opened: form.choices,
    seed: taken.seed,
    stored,
    values,
  })
  const { context, entering } = useEnteringFields()
  const choices = Object.keys(conflicts.fields).length
  const rested = useRested(choices)
  if (stored != null && choices > 0 && rested) {
    const next = take(taken, { lists, stays: (field) => field in conflicts.fields || entering(field), stored, values })
    if (next != null) {
      setOwn(next.taken)
      change(next.change)
    }
  }
  const was = { ...replaced(conflicts.seed, values), ...conflicts.asked }
  // A refused edit is kept: leaving loses only what was changed since.
  const changed = refused == null ? was : replaced(taken.opened, values)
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
    /** For `EnteringContext`. */
    entering: context,
    onChange: conflicts.onChange,
    /** The values that the next save replaces. */
    seed: conflicts.seed,
    // Both: a field can have changed since an edit that was refused for another reason.
    subtitle: [reopened.subtitle, conflicts.subtitle].filter((line) => line != null).join('\n') || undefined,
    values,
    versions: Object.fromEntries(
      Object.keys(values).map((field) => [field, `${taken.counts[field] ?? 0}-${conflicts.picks[field] ?? 0}`]),
    ) as Versions<Values>,
  }
}
