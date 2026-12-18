import { removableRowArgs } from '$lib/entities/moderation/dto'
import { recordPlanned } from '$lib/entities/moderation/record.server'
import { refuseWhileRemoved } from '$lib/entities/moderation/undo.server'
import { asCaller, asPrivileged, defineServerMutator, refuseWithField } from '$lib/sync/server/serverMutator.server'
import {
  blockPinSchema,
  createBlockSchema,
  mergeBlocksSchema,
  moveBlocksSchema,
  reorderBlocksSchema,
  restoreBlockSchema,
  setBlockLocationSchema,
  updateBlockSchema,
} from './dto'
import { deleteBlockRow, restoreBlockRow } from './lifecycle.server'
import { planBlockMerge, repointBlockMerge } from './merge.server'
import { moveBlocksRow } from './move.server'
import { reorderBlocksRow } from './order.server'
import { estimateBlockLocationRow, setBlockLocationRow } from './pin.server'
import { createBlockRow, updateBlockRow } from './save.server'

export const blocksServerMutatorDefs = {
  blocks: {
    create: defineServerMutator(createBlockSchema, async ({ args, ctx, tx }) => {
      // fallow-ignore-next-line code-duplication -- each entity's create and delete wiring, over its own schema and handler
      const { data } = await asCaller(tx, ctx, (db) => createBlockRow(args, { ...ctx, db }, refuseWithField))
      return data
    }),
    delete: defineServerMutator(removableRowArgs, async ({ args, ctx, tx }) => {
      const { data, removal } = await asCaller(tx, ctx, (db) => deleteBlockRow(args, { ...ctx, db }))
      await recordPlanned(tx, ctx, removal)
      return data
    }),
    estimateLocation: defineServerMutator(blockPinSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => estimateBlockLocationRow(args, { ...ctx, db }))
    }),
    merge: defineServerMutator(mergeBlocksSchema, async ({ args, ctx, tx }) => {
      const plan = await asCaller(tx, ctx, (db) => planBlockMerge(args, { ...ctx, db }))
      await asPrivileged(tx, (db) => repointBlockMerge(db, plan, ctx))
    }),
    move: defineServerMutator(moveBlocksSchema, async ({ args, ctx, tx }) =>
      asCaller(tx, ctx, (db) => moveBlocksRow(args, { ...ctx, db })),
    ),
    reorder: defineServerMutator(reorderBlocksSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => reorderBlocksRow(args, { ...ctx, db }))
    }),
    restore: defineServerMutator(restoreBlockSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => restoreBlockRow(args, { ...ctx, db }))
      if (args.mode === 'soft')
        await asPrivileged(tx, (db) => refuseWhileRemoved(db, 'block', data?.blockId ?? args.blockId))
      return data
    }),
    setLocation: defineServerMutator(setBlockLocationSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => setBlockLocationRow(args, { ...ctx, db }, refuseWithField))
    }),
    update: defineServerMutator(updateBlockSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => updateBlockRow(args, { ...ctx, db }, refuseWithField))
    }),
  },
}
