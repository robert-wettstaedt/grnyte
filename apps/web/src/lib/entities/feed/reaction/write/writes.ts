import type * as z from '$lib/components/forms/validation/zod'
import type { RemovalInput } from '$lib/entities/moderation/moderation/model/dto'
import { mutators } from '$lib/sync/mutators'
import { write } from '$lib/sync/write'
import type { postCommentSchema, toggleReactionSchema } from '../model/dto'

/** Answers whether the reader now holds `emoji` on the target. */
export const toggleReaction = (args: z.input<typeof toggleReactionSchema>) =>
  write<boolean>(mutators.reactions.toggle(args))

/** Answers the new comment's id. */
export const postComment = (args: z.input<typeof postCommentSchema>) =>
  write<number>(mutators.reactions.postComment(args))

/** By serial or device id; `direct` for a removal, which needs a connection. */
export const deleteComment = (commentId: number | string, removal?: RemovalInput, opts?: { direct?: boolean }) =>
  write(mutators.reactions.deleteComment({ commentId, removal }), opts)

export const restoreComment = (commentId: number | string) => write(mutators.reactions.restoreComment({ commentId }))
