import { usePowerSync } from '@powersync/react'
import { randomUUID } from 'expo-crypto'
import { useState } from 'react'
import { useSignedIn } from '../../sync/collections'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { useQueuedSave } from '../actions/useQueuedSave'
import { saveAgain } from '../refused/keptRefusal'
import { useReopened } from '../refused/useReopened'
import { openedWith, typed, type RefusedNew } from './newForm'

interface NewForm<Values> {
  /** What the form opens with when nothing was refused. */
  empty: Values
  /** As `useQueuedSave`'s. */
  leave?: (uuid: string) => Promise<(() => void) | undefined>
  /** The refused create that the form opens with, and clears the notice of with its save. */
  refused: RefusedNew<Values> | undefined
  /** The save of `values` under `uuid`, or nothing while there is nothing to save yet. */
  save: (uuid: string, values: Values) => ((form: SavingForm) => Promise<Saved>) | undefined
}

/** What a form for something new holds for all its pages: the values, one device id, the save and what was refused. */
export function useNewForm<Values extends object>({ empty, leave, refused, save }: NewForm<Values>) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const [changes, setChanges] = useState<Partial<Values>>({})
  const opened = openedWith(empty, refused)
  const values = { ...opened, ...changes }
  // One per form, so that saving again never makes a second row.
  const [fresh] = useState(randomUUID)
  const uuid = refused?.uuid ?? fresh
  const queued = useQueuedSave(
    typed(opened, changes),
    async (form) => {
      const write = save(uuid, values)
      return write && saveAgain(db, { account, refusal: refused?.refusal }, write, form)
    },
    undefined,
    leave && (() => leave(uuid)),
  )
  const reopened = useReopened(queued, refused?.reason)
  return {
    ...queued,
    ...reopened,
    onChange: (change: Partial<Values>) => setChanges((current) => ({ ...current, ...change })),
    values,
  }
}
