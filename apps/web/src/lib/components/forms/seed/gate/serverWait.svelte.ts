import type { ResolvedPathname } from '$app/types'
import { m } from '$lib/paraglide/messages'
import { awaitsServer } from '$lib/ui/connectivity/engine'
import type { SubjectTable } from '@grnyte/shared/queue/keys'

/** Holds a form on a `pending` row whose queued edits have left the device, until the server's copy arrives.
 *  Decided before the form opens: a form already shown is never switched to waiting. */
export function serverWait(
  row: () => null | undefined | { pending: boolean; uuid?: string },
  table: SubjectTable,
  id: () => number | string | undefined,
) {
  let opened = $state(false)
  const waiting = $derived(!opened && row()?.pending === true && awaitsServer(table, id(), row()?.uuid))
  $effect.pre(() => {
    if (row() != null && !waiting) opened = true
  })
  return {
    /** The state to show in place of the form while waiting, with the way back to what it edits. */
    state(primaryAction: { href: ResolvedPathname; label: string }) {
      return waiting ? { description: m.queued_waitingBody(), primaryAction, title: m.queued_waiting() } : undefined
    },
  }
}
