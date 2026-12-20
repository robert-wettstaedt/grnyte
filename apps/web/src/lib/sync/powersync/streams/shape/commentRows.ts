import type { CommentListItem } from '$lib/entities/feed/reaction/model/dto'
import { toComment, type ReactionRow } from '$lib/entities/feed/reaction/model/mapper'
import { cardRow, COMMENT } from '@grnyte/shared/powersync/cardTree'
import { json } from '@grnyte/shared/powersync/rows'

/** What `COMMENTS_SQL` answers, always one row. */
export interface ThreadRow {
  /** Null when the device does not hold the event. */
  comment_count: null | number
  roots: string
}

/** The thread's newest `limit` roots, oldest first as `commentList` reads them, and the event's synced count. */
export function threadAnswer(
  rows: readonly ThreadRow[],
  limit: number,
  userId: number | undefined,
): { comments: CommentListItem[]; count: null | number } {
  const [row] = rows
  const roots = json<Record<string, unknown>[]>(row?.roots) ?? []
  return {
    comments: roots
      .slice(0, limit)
      .map((root) => toComment(cardRow(COMMENT, root) as unknown as ReactionRow, userId))
      .reverse(),
    count: row?.comment_count ?? null,
  }
}
