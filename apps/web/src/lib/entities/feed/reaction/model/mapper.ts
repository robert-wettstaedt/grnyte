import type { CommentRemover } from '$lib/entities/moderation/moderation/model/dto'
import { reactionChips, type ReactionListItem } from '@grnyte/shared/entities/feed/reaction/chips'
import { toAuthor } from '../../../ref/displayName'
import type { CommentListItem } from './dto'

/** A reaction as Zero syncs it: the row plus the joined author. */
export interface ReactionRow {
  body: string
  /** The answers, on a top-level comment. Absent on a reply and on every emoji row. */
  children?: readonly ReactionRow[]
  createdAt?: null | number
  deletedAt?: null | number
  id: number
  /** Set on the device while a queued comment has not uploaded; the server never sends it. */
  pending?: boolean | null
  removedBy?: CommentRemover | null
  type: string
  user?: undefined | { username: string }
  userFk: null | number
  uuid?: null | string
}

/**
 * One comment, with its answers under it.
 *
 * The reader is a parameter rather than something the mapper reaches for, the way `toEvent` takes
 * the regions: `mine` is what the delete control reads, and it is the only field here that is
 * about who is looking rather than about the row.
 */
export function toComment(row: ReactionRow, currentUserFk: number | undefined): CommentListItem {
  const children = row.children ?? []

  return {
    author: toAuthor(row.userFk, row.user?.username),
    body: row.body,
    createdAt: row.createdAt ?? 0,
    id: row.id,
    mine: row.userFk === currentUserFk,
    pending: row.pending === true,
    // Both hang off `parent_fk` and arrive through one relation, so the split is here rather than
    // in the query. See `listComments`.
    reactions: reactionChips(children.filter((child) => child.type === 'emoji').map(toReaction), currentUserFk),
    replies: children.filter((child) => child.type === 'comment').map((child) => toComment(child, currentUserFk)),
    uuid: row.uuid ?? '',
    // Only a root still held by its replies arrives deleted. A row cascaded before placeholders has no marker.
    ...(row.deletedAt != null && { body: '', removedBy: row.removedBy ?? 'author' }),
  }
}

export function toReaction(row: ReactionRow): ReactionListItem {
  return {
    emoji: row.body,
    userFk: row.userFk,
    userName: toAuthor(row.userFk, row.user?.username).name,
  }
}
