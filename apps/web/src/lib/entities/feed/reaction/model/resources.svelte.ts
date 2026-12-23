import { powerSyncOpen } from '$lib/sync/powersync/db/db.svelte'
import { sqlResource } from '$lib/sync/powersync/live/resource.svelte'
import { holdThread } from '$lib/sync/powersync/live/threads'
import { threadAnswer, type ThreadRow } from '$lib/sync/powersync/streams/shape/commentRows'
import type { QueryResource } from '$lib/sync/resource/resource.svelte'
import { isOnline } from '$lib/ui/connectivity/online.svelte'
import { getGlobalState } from '$lib/ui/context/global.svelte'
import { COMMENTS_SQL } from '@grnyte/shared/powersync/sql'
import type { QueryPhase } from '@grnyte/shared/sync/phase'
import type { CommentListItem } from './dto'

/** How much further back "load earlier" reaches each time, matching the query's first window. */
export const COMMENT_PAGE_SIZE = 30

export interface CommentListFilter {
  eventId: number
  /** Sync window. Defaults to the query's 30; bump it to reach further back. */
  limit?: number
}

/**
 * One event's thread, oldest first, from the device: held while `enabled`, read with its authors (`members`). Never the
 * server read, so a thread not synced yet is loading online. Offline, one never held answers from its event's count.
 */
export function commentList(
  filter: () => CommentListFilter,
  opts?: { enabled?: () => boolean },
): QueryResource<CommentListItem[]> {
  const global = getGlobalState()
  const on = () => opts?.enabled?.() !== false
  const eventId = $derived(filter().eventId)

  $effect(() => {
    if (on() && powerSyncOpen()) return holdThread(eventId)
  })

  // The whole thread, cut to the window here: a limit in the statement would empty the list on "load earlier".
  const thread = sqlResource(
    () => COMMENTS_SQL,
    () => [eventId],
    (rows: ThreadRow[]) => (rows.length === 0 ? undefined : rows),
    () => [{ name: 'thread', parameters: { event_id: eventId } }, 'members'],
    opts,
  )
  const answer = $derived(
    thread.data == null ? undefined : threadAnswer(thread.data, filter().limit ?? COMMENT_PAGE_SIZE, global.user?.id),
  )

  return {
    get data() {
      return answer?.comments ?? []
    },
    get phase(): QueryPhase {
      const phase = thread.phase
      // The statement's one row is never empty: the comments are.
      if (phase.kind === 'answered') return { empty: answer?.comments.length === 0, kind: 'answered' }
      // Synced before a reload: no comments yet is not the empty state until confirmed.
      if (phase.kind === 'arriving' && !answer?.comments.length) return { kind: 'loading' }
      if (isOnline() || phase.kind !== 'unavailable') return phase
      if (answer == null) return { kind: 'loading' }
      // Never held: the device has only its own queued comments, and the card's count says whether there is more.
      if (answer.count === 0) return { empty: answer.comments.length === 0, kind: 'answered' }
      return { excluded: answer.count == null, kind: 'unavailable' }
    },
  }
}
