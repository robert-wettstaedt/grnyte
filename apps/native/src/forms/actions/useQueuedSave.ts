import type { Conflict } from '@grnyte/shared/queue/queue'
import { useState } from 'react'
import { useSubmit } from '../../auth/ui/useSubmit'
import { saveFailed } from '../../feedback/haptics'
import { m } from '../../paraglide/messages'
import { toaster } from '../../ui/toast/toaster'
import { useLeaveGuard } from '../useLeaveGuard'
import { useStillOpen } from '../useStillOpen'
import type { Saved, SavingForm } from './saveQueued'

const announce = (waiting: boolean) =>
  toaster.create(
    waiting ? { title: m.form_savedOnDevice(), type: 'info' } : { title: m.common_saved(), type: 'success' },
  )

/**
 * A form's save through `saveQueued`, its way out and what it says. `changed`: leaving would lose something. `save`
 * gets what `submit` is called with, and answers nothing when there is nothing to save yet. `onConflicts`: the form shows them at their fields, in place of the refusal.
 * `leave`: asked after a save while the form is open, it answers the way out where that is not the way back.
 */
export function useQueuedSave<Args extends unknown[]>(
  changed: boolean,
  save: (form: SavingForm, ...args: Args) => Promise<Saved | undefined>,
  onConflicts?: (conflicts: readonly Conflict[]) => void,
  leave?: () => Promise<(() => void) | undefined>,
) {
  const [stored, setStored] = useState(false)
  const isOpen = useStillOpen()
  // While it waits for the server: leaving then loses nothing.
  const { cancel, finish } = useLeaveGuard(changed && !stored)
  // fallow-ignore-next-line complexity -- CRAP only: no component runner; `saveQueued` has the tests, checked on devices
  const { busy, refusal, submit } = useSubmit(async (...args: Args) => {
    try {
      const saved = await save({ isOpen, onStored: () => setStored(true) }, ...args)
      if (saved == null) return
      if ('refusal' in saved) {
        if (onConflicts == null || !saved.conflicts?.length) return saved.refusal
        // Of a form that is gone the refusal's notice tells.
        if (!isOpen()) return
        saveFailed()
        onConflicts(saved.conflicts)
        return
      }
      announce(saved.waiting)
      finish(isOpen() ? await leave?.() : undefined)
    } finally {
      setStored(false)
    }
  })
  return { busy, cancel, refusal, submit }
}
