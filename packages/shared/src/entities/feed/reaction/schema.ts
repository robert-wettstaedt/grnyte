import { formError } from '#forms/formError'
import * as z from '#forms/zod'
import emojiRegex from 'emoji-regex'

/** How long a comment may be, as the `reactions_body_fits_type` CHECK has it. */
export const COMMENT_MAX_LENGTH = 5000

const wholeEmoji = new RegExp(`^(?:${emojiRegex().source})$`)

/** A character that shows as text unless U+FE0F or a skin tone follows, such as U+2764. */
const bareSymbol = /(?!\p{Emoji_Presentation})\p{Emoji}(?![\uFE0F\p{Emoji_Modifier}])/u

/** Whether `value` is one emoji of the Unicode RGI set, skin tones and joined ones included. Not `\p{RGI_Emoji}`:
 *  that needs the `v` flag, which Hermes, the engine of the native app, lacks. */
function isEmoji(value: string): boolean {
  return wholeEmoji.test(value) && !bareSymbol.test(value)
}

/** Drops a variation selector (U+FE0F) from an emoji that needs none: the picker sends many with it, which RGI does
 *  not match. A red heart keeps its own, since U+2764 alone is a text glyph. */
function normalizeEmoji(value: string): string {
  return value.replaceAll(/(\p{Emoji_Presentation})\uFE0F+/gu, '$1')
}

/** A device-made emoji row's id: negative, so it never meets a serial id, and one per target. */
export const optimisticReactionId = (eventId: number, commentId?: number) =>
  commentId == null ? -2 * eventId : -2 * commentId - 1

export const toggleReactionSchema = z.object({
  /** A comment on that event, when the reaction is on what somebody SAID rather than on the card. */
  commentId: z.optional(z.int().check(z.positive())),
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
