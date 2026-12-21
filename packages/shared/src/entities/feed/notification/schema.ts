import * as z from '#forms/zod'

/**
 * `userId` is for the optimistic write only: the server marks its own caller's rows. `upTo` is the
 * newest shown row's `created_at` in floored epoch ms; absent marks all (tabs from before it, #1224).
 */
export const markReadSchema = z.object({
  upTo: z.optional(z.int().check(z.positive())),
  userId: z.optional(z.int()),
})

export const markFeedSeenSchema = z.object({ seenAt: z.int().check(z.positive()), userId: z.optional(z.int()) })
