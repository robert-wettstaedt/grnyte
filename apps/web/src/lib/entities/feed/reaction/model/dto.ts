import * as z from '$lib/components/forms/validation/zod'
import { removalSchema, type CommentRemover } from '$lib/entities/moderation/moderation/model/dto'
import type { Author } from '$lib/entities/ref/displayName'
import { commentIdSchema } from '@grnyte/shared/entities/feed/reaction/schema'

/** One comment under a card, ready to render. */
export interface CommentListItem {
  author: Author
  /** Markdown, with the same `!type:id!` references every description carries. */
  body: string
  createdAt: number
  id: number
  /** Whether the signed-in user wrote it, which is what the delete control reads. */
  mine: boolean
  /** Queued on this device and not uploaded yet. */
  pending: boolean
  /**
   * The emoji sent on THIS comment, already folded into chips.
   *
   * A comment is a thing people react to as much as a card is, and the table already allows it:
   * an emoji whose `parent_fk` is a comment takes its own slot in `reactions_one_emoji_idx`, so
   * one person holds one emoji per comment on top of the one they hold on the card.
   */
  reactions: ReactionChip[]
  /** Set on a removed root kept for its live replies, which renders as a placeholder. */
  removedBy?: CommentRemover
  /**
   * The answers to this comment, oldest first.
   *
   * One level, and only one: `postComment` re-points a reply to a reply at the same parent, so a
   * thread is a list of comments each with a flat list of answers rather than a tree nobody can
   * read on a phone. Empty on a reply itself.
   */
  replies: CommentListItem[]
  /** The device id, which names a comment in a write before it has a serial. */
  uuid: string
}

/**
 * One emoji chip on an event: the emoji, how many people sent it, and whether you are one of them.
 *
 * Counted over one event's reactions and nothing else.
 */
export interface ReactionChip {
  count: number
  emoji: string
  /** Whether the signed-in user is one of the reactors, which is what the toggle reads. */
  mine: boolean
  /** Every reactor, in the order they arrived. What the long press popover lists. */
  names: string[]
}

/** One person's one emoji on one event. */
export interface ReactionListItem {
  emoji: string
  userFk: null | number
  /** The reactor's username; empty while the user row has not synced. */
  userName: string
}

/**
 * The quick row, in this order, for everyone.
 *
 * Fixed rather than recently-used: a reordering row means the button under your thumb changes
 * meaning week to week, and for five fingertip-sized targets that is how the wrong one gets sent.
 * Muscle memory is the point.
 *
 * Five distinct meanings, not three shades of "nice": agreement, disagreement, effort, impressed,
 * doubt. The full picker is behind them; this is only what the app promotes.
 */
export const QUICK_REACTIONS = ['👍', '👎', '💪', '🔥', '🤔'] as const

export const deleteCommentSchema = z.extend(commentIdSchema, { removal: z.optional(removalSchema) })
