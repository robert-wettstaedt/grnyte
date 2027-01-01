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
import type { EditState } from '../../row/useEditable'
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
  /** What the form opens with. */
  seed: undefined | Values
  state: EditState
}

type Opened<Values> =
  | {
      /** The values that the next save replaces. */
      seed: Values
      state: 'ready'
      values: Values
    }
  | { seed?: undefined; state: Exclude<EditState, 'ready'>; values?: undefined }

/** What a form changes of a row, its conflicts and its save, for all its pages. After a conflict it takes over what others changed. */
// fallow-ignore-next-line complexity -- CRAP only: no hook runner; its rules have tests, checked on devices
export function useEditForm<Values extends Record<string, unknown>>({
  lists,
  live,
  refused,
  replaced,
  save,
  seed,
  state,
}: EditForm<Values>) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const form = refused?.form ?? (seed && { choices: [], seed, values: seed })
  // The row and its refused edit arrive after the first render.
  const [own, setOwn] = useState<Taken<Values>>()
  const taken = own ?? (form && { counts: {}, opened: form.values, seed: form.seed })
  const [changes, setChanges] = useState<Partial<Values>>({})
  const change = (more: Partial<Values>) => setChanges((current) => ({ ...current, ...more }))
  const values = taken && { ...taken.opened, ...changes }
  // A write of this device stands there until the server's copy replaces it.
  const stored = live == null || live.pending === 1 ? undefined : live.values
  const conflicts = useConflicts<Values>({
    onChange: change,
    opened: form?.choices ?? [],
    seed: taken?.seed,
    stored,
    values,
  })
  const { context, entering } = useEnteringFields()
  const choices = Object.keys(conflicts.fields).length
  const rested = useRested(choices)
  if (taken != null && values != null && stored != null && choices > 0 && rested) {
    const next = take(taken, { lists, stays: (field) => field in conflicts.fields || entering(field), stored, values })
    if (next != null) {
      setOwn(next.taken)
      change(next.change)
    }
  }
  const edit = values && conflicts.seed && { values, was: { ...replaced(conflicts.seed, values), ...conflicts.asked } }
  // A refused edit is kept: leaving loses only what was changed since.
  const changed = refused != null && taken != null && values != null ? replaced(taken.opened, values) : edit?.was
  const queued = useQueuedSave(
    Object.keys(changed ?? {}).length > 0,
    async (form) => edit && saveAgain(db, { account, refusal: refused?.refusal }, (saving) => save(edit, saving), form),
    conflicts.add,
  )
  const reopened = useReopened(queued, refused?.reason)
  const opened: Opened<Values> =
    state !== 'ready'
      ? { state }
      : values == null || conflicts.seed == null
        ? { state: 'waiting' }
        : { seed: conflicts.seed, state, values }
  return {
    ...queued,
    ...reopened,
    conflicts: conflicts.fields,
    /** For `EnteringContext`. */
    entering: context,
    onChange: conflicts.onChange,
    // Both: a field can have changed since an edit that was refused for another reason.
    subtitle: [reopened.subtitle, conflicts.subtitle].filter((line) => line != null).join('\n') || undefined,
    ...opened,
    // It is about values: a form that shows none yet shows it with them.
    refusal: opened.values == null ? undefined : reopened.refusal,
    versions: Object.fromEntries(
      Object.keys(values ?? {}).map((field) => [field, `${taken?.counts[field] ?? 0}-${conflicts.picks[field] ?? 0}`]),
    ) as Versions<Values>,
  }
}
