import { asPrivileged, defineServerMutator } from '$lib/sync/server/serverMutator.server'
import { undoRemovalSchema } from '../model/dto'
import { undoRemovalRow } from '../removal/undo.server'

export const moderationServerMutatorDefs = {
  moderation: {
    undoRemoval: defineServerMutator(undoRemovalSchema, async ({ args, ctx, tx }) => {
      // Privileged: the decision is readable to nobody but the login role; the body gates on its region or app admin.
      await asPrivileged(tx, (db) => undoRemovalRow(args, { ...ctx, db }))
    }),
  },
}
