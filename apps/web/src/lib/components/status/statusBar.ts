/**
 * What the status bar decides, apart from how it draws it.
 *
 * Out of `StatusBar.svelte` so it is reachable: `mutate` globs only ever match `*.ts`, so logic
 * with a rule this specific was unmutatable while it lived in a `<script module>` block.
 */
import type { IconName } from '$lib/components/display/visual/Icon/icons'
import { m } from '$lib/paraglide/messages'
import type { ConnectionName } from '$lib/sync/resource/connection'

/** The person's queued changes (read marks aside), and whether a browser tab could lose them. */
export interface Queued {
  /** The browser holds an install prompt to fire. */
  canPrompt?: boolean
  count: number
  installed: boolean
}

/** The sync's catch-up after a return to the foreground. `pending`: stale and catching up, but not shown yet. */
export type ResumeState = 'catchingUp' | 'idle' | 'pending' | 'stalled'

export interface Status {
  action?: 'install' | 'reload'
  /** What the message leaves out, behind a tap; absent for a state that fits one line. */
  detail?: () => string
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
  queued: Queued = { count: 0, installed: true },
): null | Status {
  // Offline first: the more specific and more actionable diagnosis of a sync that is not running,
  // and it keeps "not syncing" honestly meaning "your net is fine, ours is not".
  if (!online) return offline(queued)

  if (connection !== 'connected') {
    return {
      detail: m.status_reconnectingDetail,
      icon: 'alert-triangle',
      message: m.status_reconnectingShort,
      role: 'status',
      tone: 'preset-tonal-warning',
    }
  }

  if (resume === 'stalled') return NOT_SYNCING
  if (resume === 'catchingUp') {
    return {
      detail: m.status_catchingUpDetail,
      icon: 'alert-triangle',
      message: m.status_catchingUpShort,
      role: 'status',
      tone: 'preset-tonal-warning',
    }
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

/** A browser tab may drop its storage after a week unused, the queue with it. */
function offline({ canPrompt, count, installed }: Queued): Status {
  const saved = () => (count > 0 ? m.status_offlineQueuedDetail() : m.status_offlineSavedDetail())
  const atRisk = count > 0 && !installed
  return {
    action: atRisk && canPrompt ? 'install' : undefined,
    detail: atRisk ? () => `${saved()} ${m.status_keepQueued()}` : saved,
    icon: 'no-signal',
    message: () => (count > 0 ? m.status_offlineQueuedShort({ count }) : m.status_offlineShort()),
    role: 'status',
    tone: 'preset-tonal-warning',
  }
}
