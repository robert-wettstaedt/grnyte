import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import { recordPlanned } from '$lib/entities/moderation/moderation/record/record.server'
import { refuseWhileRemoved } from '$lib/entities/moderation/moderation/removal/undo.server'
import { asCaller, asPrivileged, defineServerMutator, refuseWithField } from '$lib/sync/write/serverMutator.server'
import {
  blockGeolocationSchema,
  createBlockSchema,
  mergeBlocksSchema,
  moveBlocksSchema,
  reorderBlocksSchema,
  setBlockGeolocationSchema,
  updateBlockSchema,
} from '@grnyte/shared/entities/guidebook/block/schema'
import { estimateBlockGeolocationRow, setBlockGeolocationRow } from '../geolocation/geolocation.server'
import { restoreBlockSchema } from '../model/dto'
import { reorderBlocksRow } from '../order/order.server'
import { planBlockMerge, repointBlockMerge } from '../restructure/merge.server'
import { moveBlocksRow } from '../restructure/move.server'
import { deleteBlockRow, restoreBlockRow } from './lifecycle.server'
import { createBlockRow, updateBlockRow } from './save.server'

const estimateGeolocation = defineServerMutator(blockGeolocationSchema, async ({ args, ctx, tx }) => {
  await asCaller(tx, ctx, (db) => estimateBlockGeolocationRow(args, { ...ctx, db }))
})

const setGeolocation = defineServerMutator(setBlockGeolocationSchema, async ({ args, ctx, tx }) => {
  await asCaller(tx, ctx, (db) => setBlockGeolocationRow(args, { ...ctx, db }, refuseWithField))
})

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
    estimateGeolocation,
    /** @deprecated Use `estimateGeolocation`; kept one release for open tabs. */
    estimateLocation: estimateGeolocation,
    merge: defineServerMutator(mergeBlocksSchema, async ({ args, ctx, tx }) => {
      const plan = await asCaller(tx, ctx, (db) => planBlockMerge(args, { ...ctx, db }, refuseWithField))
      if (plan != null) await asPrivileged(tx, (db) => repointBlockMerge(db, plan, ctx))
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
    setGeolocation,
    /** @deprecated Use `setGeolocation`; kept one release for open tabs. */
    setLocation: setGeolocation,
    update: defineServerMutator(updateBlockSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => updateBlockRow(args, { ...ctx, db }, refuseWithField))
    }),
  },
}
