import { commentIdSchema, postCommentSchema, toggleReactionSchema } from '@grnyte/shared/entities/feed/reaction/schema'
import { defineMutator } from '@rocicorp/zero'
import { deleteCommentSchema } from '../model/dto'

const waitForServer = async () => {}

export const reactionsMutatorDefs = {
  reactions: {
    deleteComment: defineMutator(deleteCommentSchema, waitForServer),
    postComment: defineMutator(postCommentSchema, waitForServer),
    restoreComment: defineMutator(commentIdSchema, waitForServer),
    toggle: defineMutator(toggleReactionSchema, waitForServer),
  },
}
