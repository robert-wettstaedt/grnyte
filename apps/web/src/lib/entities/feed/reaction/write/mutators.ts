import { defineMutator } from '@rocicorp/zero'
import { commentIdSchema, deleteCommentSchema, postCommentSchema, toggleReactionSchema } from '../model/dto'

const waitForServer = async () => {}

export const reactionsMutatorDefs = {
  reactions: {
    deleteComment: defineMutator(deleteCommentSchema, waitForServer),
    postComment: defineMutator(postCommentSchema, waitForServer),
    restoreComment: defineMutator(commentIdSchema, waitForServer),
    toggle: defineMutator(toggleReactionSchema, waitForServer),
  },
}
