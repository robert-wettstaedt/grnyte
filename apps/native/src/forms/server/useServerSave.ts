import type { Conflict } from '@grnyte/shared/queue/queue'
import type { Href } from 'expo-router'
import type { Refusal } from '../../auth/api'
import { message } from '../../auth/message'
import { useSubmit } from '../../auth/ui/useSubmit'
import { saveFailed } from '../../feedback/haptics'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'
import type { Written } from '../../sync/write/direct'
import { toaster } from '../../ui/toast/toaster'
import { showRefusal } from '../showRefusal'
import { useLeaveGuard } from '../useLeaveGuard'
import { useStillOpen } from '../useStillOpen'
import { refusalOf } from './saved'

type Outcome<T> = { conflicts?: readonly Conflict[]; refusal: Refusal } | { data: T }

interface ServerSave<T> {
  /** Leaving would lose something. */
  changed: boolean
  /** The form shows them at their fields, in place of the refusal. */
  onConflicts?: (conflicts: readonly Conflict[]) => void
  /** Saved, with the form still open: `finish` closes it, onto a page if given. */
  onSaved: (data: T, finish: (to?: Href) => void) => void
  /** What `useSignedIn().write` answered, a refusal of the form's own check, or nothing when there is nothing to save. */
  save: () => Promise<Refusal | undefined | Written<T>>
}

/**
 * A form's save through a direct write, where the PWA saves online only too: its way out and what it says. A save
 * is told by a toast, a refusal of a form that was left meanwhile by a dialog, and the form of an account that closed not at all.
 */
export function useServerSave<T>({ changed, onConflicts, onSaved, save }: ServerSave<T>) {
  const { isOpen: accountOpen } = useSignedIn()
  const formOpen = useStillOpen()
  const { cancel, finish } = useLeaveGuard(changed)
  const { busy, refusal, submit } = useSubmit(async () => {
    const answer = await save().catch((): Refusal => ({ code: 'auth_unexpectedError' }))
    // The next account, or the sign-in page, must not hear of this one's write.
    if (answer == null || !accountOpen()) return
    const outcome = outcomeOf(answer)
    if ('data' in outcome) {
      // Also with the form open: its close can be dropped by a discard that was asked meanwhile.
      toaster.create({ title: m.common_saved(), type: 'success' })
      return void (formOpen() && onSaved(outcome.data, finish))
    }
    if (!formOpen()) return void showRefusal(message(outcome.refusal))
    if (onConflicts == null || !outcome.conflicts?.length) return outcome.refusal
    saveFailed()
    onConflicts(outcome.conflicts)
  })
  return { busy, cancel, refusal, submit }
}

function outcomeOf<T>(answer: Refusal | Written<T>): Outcome<T> {
  if (!('status' in answer)) return { refusal: answer }
  if (answer.status === 'saved') return { data: answer.data }
  return { conflicts: answer.status === 'refused' ? answer.conflicts : undefined, refusal: refusalOf(answer) }
}
