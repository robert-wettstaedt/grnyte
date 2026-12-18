/**
 * What the status bar decides, apart from how it draws it.
 *
 * Out of `StatusBar.svelte` so it is reachable: `mutate` globs only ever match `*.ts`, so logic
 * with a rule this specific was unmutatable while it lived in a `<script module>` block.
 */
import type { IconName } from '$lib/components/Icon/icons'
import { m } from '$lib/paraglide/messages'
import type { ConnectionName } from '$lib/sync/connection'

/** The sync's catch-up after a return to the foreground. `pending`: stale and catching up, but not shown yet. */
export type ResumeState = 'catchingUp' | 'idle' | 'pending' | 'stalled'

export interface Status {
  action?: 'reload'
  icon: IconName
  message: () => string
  role: 'alert' | 'status'
  tone: string
}

const NOT_SYNCING: Status = {
  action: 'reload',
  icon: 'alert-triangle',
  message: m.status_notSyncing,
  role: 'alert',
  tone: 'preset-tonal-error',
}

/**
 * The single message to show, first match wins. `connection` is the settled sync connection
 * (see the hold in the component). Offline suppresses the reconnecting and stalled branches.
 */
export function resolveStatus(
  online: boolean,
  connection: ConnectionName,
  updateReady: boolean,
  resume: ResumeState = 'idle',
): null | Status {
  // Offline first: the more specific and more actionable diagnosis of a sync that is not running,
  // and it keeps "not syncing" honestly meaning "your net is fine, ours is not".
  if (!online) {
    return { icon: 'no-signal', message: m.status_offline, role: 'status', tone: 'preset-tonal-warning' }
  }

  if (connection !== 'connected') {
    return { icon: 'alert-triangle', message: m.status_reconnecting, role: 'status', tone: 'preset-tonal-warning' }
  }

  if (resume === 'stalled') return NOT_SYNCING
  if (resume === 'catchingUp') {
    return { icon: 'alert-triangle', message: m.status_catchingUp, role: 'status', tone: 'preset-tonal-warning' }
  }

  // Last: the swap happens by itself at the next screen change, so this is for the reader parked
  // on one screen.
  if (updateReady) {
    return {
      action: 'reload',
      icon: 'info',
      message: m.status_updateReady,
      role: 'status',
      tone: 'preset-tonal-primary',
    }
  }

  return null
}
