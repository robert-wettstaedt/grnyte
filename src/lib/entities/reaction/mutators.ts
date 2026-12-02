import type { QueryContext } from '$lib/zero/permissions'
import { zql } from '$lib/zero/zero-schema.gen'
import { defineMutator } from '@rocicorp/zero'
import {
  commentIdSchema,
  deleteCommentSchema,
  optimisticReactionId,
  postCommentSchema,
  toggleReactionSchema,
} from './dto'

const waitForServer = async () => {}

export const reactionsMutatorDefs = {
  reactions: {
    deleteComment: defineMutator(deleteCommentSchema, waitForServer),
    postComment: defineMutator(postCommentSchema, waitForServer),
    restoreComment: defineMutator(commentIdSchema, waitForServer),
    // The chip moves locally to the state the tap names: off clears this emoji, on clears whatever
    // this reader holds on the target and adds this one. The server's rows replace these when they sync.
    // fallow-ignore-next-line complexity -- CRAP only: no harness runs a Zero optimistic write; the Zero build's drive checks it
    toggle: defineMutator(toggleReactionSchema, async ({ args, ctx, tx }) => {
      const event = await tx.run(zql.events.where('id', args.eventId).one())
      // Every tap from this client names its state; without one the server decides.
      if (args.userId == null || event == null || args.on == null) return

      const slot = zql.reactions
        .where('eventFk', args.eventId)
        .where('userFk', args.userId)
        .where('type', 'emoji')
        .where('deletedAt', 'IS', null)
      const held = await tx.run(
        args.commentId == null ? slot.where('parentFk', 'IS', null) : slot.where('parentFk', args.commentId),
      )
      if (args.on && held.some((row) => row.body === args.emoji)) return
      for (const row of held) {
        if (args.on || row.body === args.emoji) await tx.mutate.reactions.update({ deletedAt: Date.now(), id: row.id })
      }
      if (!args.on) return

      await tx.mutate.reactions.upsert({
        // shortcut: Zero's context is untyped until `DefaultTypes.context` is registered.
        authUserFk: (ctx as QueryContext | undefined)?.authUserId ?? '',
        body: args.emoji,
        createdAt: Date.now(),
        deletedAt: null,
        eventFk: args.eventId,
        // Upserted, because a re-tap before the server's row syncs lands on the row it soft-deleted.
        id: optimisticReactionId(args.eventId, args.commentId),
        parentFk: args.commentId ?? null,
        regionFk: event.regionFk,
        type: 'emoji',
        userFk: args.userId,
      })
    }),
  },
}
