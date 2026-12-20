import type { CommentListItem } from '$lib/entities/reaction/dto'
import { toComment, type ReactionRow } from '$lib/entities/reaction/mapper'
import { cardRow, type CardNode } from './cardTree'
import { json } from './rows'

/** What `COMMENTS_SQL` answers, always one row. */
export interface ThreadRow {
  /** Null when the device does not hold the event. */
  comment_count: null | number
  roots: string
}

const author: CardNode = { key: 'user', on: '{a}.nid = {p}.user_fk', table: 'users' }
const live = (nested: CardNode[]): CardNode => ({
  key: 'children',
  many: '{a}.created_at, {a}.nid',
  nested,
  on: '{a}.parent_fk = {p}.nid and {a}.deleted_at is null',
  table: 'reactions',
})

/** A root comment as `listComments` relates it, over a reaction aliased `r`. */
export const COMMENT: Exclude<CardNode, { text: string }> = {
  alias: 'r',
  key: 'comment',
  nested: [author, live([author, live([author])])],
  on: '',
  table: 'reactions',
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
