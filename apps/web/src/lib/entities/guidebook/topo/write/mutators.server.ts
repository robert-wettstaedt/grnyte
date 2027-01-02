import { removableIdArgs } from '$lib/entities/moderation/moderation/model/dto'
import { recordPlanned } from '$lib/entities/moderation/moderation/record/record.server'
import { asCaller, defineServerMutator, refuseWithField } from '$lib/sync/write/serverMutator.server'
import { reorderToposSchema, saveTopoLinesSchema } from '@grnyte/shared/entities/guidebook/topo/schema'
import { createTopoSchema, replaceTopoImageSchema } from '../model/dto'
import { createTopoRow, deleteTopoRow, reorderToposRow, replaceTopoImageRow, saveTopoLinesRow } from './edit.server'

export const toposServerMutatorDefs = {
  topos: {
    create: defineServerMutator(createTopoSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => createTopoRow(args, { ...ctx, db }))
      return data
    }),
    delete: defineServerMutator(removableIdArgs, async ({ args, ctx, tx }) => {
      const { removal } = await asCaller(tx, ctx, (db) => deleteTopoRow(args, { ...ctx, db }))
      await recordPlanned(tx, ctx, removal)
    }),
    reorder: defineServerMutator(reorderToposSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => reorderToposRow(args, { ...ctx, db }))
    }),
    replaceImage: defineServerMutator(replaceTopoImageSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => replaceTopoImageRow(args, { ...ctx, db }))
      return data
    }),
    saveLines: defineServerMutator(saveTopoLinesSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => saveTopoLinesRow(args, { ...ctx, db }, refuseWithField))
    }),
  },
}
