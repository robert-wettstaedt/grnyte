import { formError } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import { removalSchema, type CommentRemover } from '$lib/entities/moderation/moderation/model/dto'
import type { Author } from '$lib/entities/ref/displayName'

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

/**
 * How long a comment may be, matching the `reactions_body_fits_type` CHECK.
 *
 * Stated here rather than only in the database so the composer can count down to the same number
 * the constraint enforces, instead of failing the write at 5001 characters.
 */
export const COMMENT_MAX_LENGTH = 5000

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

/**
 * Whether a string is exactly one emoji, as the Unicode RGI set defines one.
 *
 * `RGI_Emoji` is a property OF STRINGS, so it needs the `v` flag, and that is the point: it
 * matches a skin tone modifier and a ZWJ sequence (🧗‍♀️) as the single emoji a reader sees, which
 * `\p{Extended_Pictographic}` splits into pieces. Node 24 and every browser the app supports have
 * it.
 */
export function isEmoji(value: string): boolean {
  return /^\p{RGI_Emoji}$/v.test(value)
}

/**
 * Drop a variation selector that says what the character already says.
 *
 * The picker's data stores 152 of its emoji with a trailing U+FE0F even where the base character
 * is `Emoji_Presentation` on its own: its thumbs up is `U+1F44D U+FE0F`. RGI does not match those
 * (`Basic_Emoji` is emoji-presentation alone OR emoji-plus-FE0F, never both), so validating them
 * as sent rejects most of the picker; storing them as sent files a second chip beside the quick
 * row's identical-looking one.
 *
 * Only where it is redundant. `U+2764 U+FE0F` is a red heart and `U+2764` alone is a text glyph,
 * so stripping unconditionally would change what the reader sees.
 */
export function normalizeEmoji(value: string): string {
  return value.replaceAll(/(\p{Emoji_Presentation})\uFE0F/gu, '$1')
}

/** A device-made emoji row's id: negative, so it never meets a serial id, and one per target. */
export const optimisticReactionId = (eventId: number, commentId?: number) =>
  commentId == null ? -2 * eventId : -2 * commentId - 1

export const toggleReactionSchema = z.object({
  /** A comment on that event, when the reaction is on what somebody SAID rather than on the card. */
  commentId: z.optional(z.int().check(z.positive())),
  // Normalised BEFORE validating, because most of the picker's emoji arrive carrying a variation
  // selector the character does not need, which RGI does not match. See `normalizeEmoji`.
  emoji: z.pipe(z.string(), z.transform(normalizeEmoji)).check(z.refine(isEmoji, 'not a single emoji')),
  eventId: z.int().check(z.positive()),
  /** Hold (true) or clear (false) this emoji, so a resent tap lands in the same state. Absent: flip, for older tabs. */
  on: z.optional(z.boolean()),
  /** The reactor, for the optimistic row only: the server reads its own caller. */
  userId: z.optional(z.int()),
})

/** A comment by its serial, or by the device id it was queued under before it uploaded. */
const commentRef = z.union([z.int().check(z.positive()), z.uuid()])

export const postCommentSchema = z.object({
  body: z
    .string({ error: formError('form_required') })
    .check(
      z.trim(),
      z.minLength(1, { error: formError('form_required') }),
      z.maxLength(COMMENT_MAX_LENGTH, { error: formError('form_charsMax', { count: COMMENT_MAX_LENGTH }) }),
    ),
  eventId: z.int().check(z.positive()),
  /** The comment being answered. Absent for a new top-level comment. */
  parentId: z.optional(commentRef),
  /** The device id, so a resend answers the comment the first send made. */
  uuid: z.optional(z.uuid()),
})

export const commentIdSchema = z.object({ commentId: commentRef })

export const deleteCommentSchema = z.extend(commentIdSchema, { removal: z.optional(removalSchema) })
