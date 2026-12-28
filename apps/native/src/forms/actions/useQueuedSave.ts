import type { Conflict } from '@grnyte/shared/queue/queue'
import { useEffect, useRef, useState } from 'react'
import { useSubmit } from '../../auth/ui/useSubmit'
import { saveFailed } from '../../feedback/haptics'
import { m } from '../../paraglide/messages'
import { toaster } from '../../ui/toast/toaster'
import { useLeaveGuard } from '../useLeaveGuard'
import type { Saved, SavingForm } from './saveQueued'

const announce = (waiting: boolean) =>
  toaster.create(
    waiting ? { title: m.form_savedOnDevice(), type: 'info' } : { title: m.common_saved(), type: 'success' },
  )

/**
 * A form's save through `saveQueued`, its way out and what it says. `changed`: leaving would lose something. `save`
 * answers nothing when there is nothing to save yet. `onConflicts`: the form shows them at their fields, in place of the refusal.
 */
export function useQueuedSave(
  changed: boolean,
  save: (form: SavingForm) => Promise<Saved | undefined>,
  onConflicts?: (conflicts: readonly Conflict[]) => void,
) {
  const [stored, setStored] = useState(false)
  const open = useRef(true)
  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])
  // While it waits for the server: leaving then loses nothing.
  const { cancel, finish } = useLeaveGuard(changed && !stored)
  // fallow-ignore-next-line complexity -- CRAP only: no component runner; `saveQueued` has the tests, checked on devices
  const { busy, refusal, submit } = useSubmit(async () => {
    try {
      const saved = await save({ isOpen: () => open.current, onStored: () => setStored(true) })
      if (saved == null) return
      if ('refusal' in saved) {
        if (onConflicts == null || !saved.conflicts?.length) return saved.refusal
        // Of a form that is gone the refusal's notice tells.
        if (!open.current) return
        saveFailed()
        onConflicts(saved.conflicts)
        return
      }
      announce(saved.waiting)
      finish()
    } finally {
      setStored(false)
    }
  })
  return { busy, cancel, refusal, submit }
}
