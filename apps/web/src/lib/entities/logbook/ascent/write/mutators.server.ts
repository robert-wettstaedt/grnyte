import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import { recordPlanned } from '$lib/entities/moderation/moderation/record/record.server'
import { asCaller, defineServerMutator, refuseWithField } from '$lib/sync/write/serverMutator.server'
import { ascentActionSchema, updateAscentSchema } from '@grnyte/shared/entities/logbook/ascent/schema'
import { deleteAscentRow } from './lifecycle.server'
import { createAscentRow, updateAscentRow } from './save.server'

export const ascentsServerMutatorDefs = {
  ascents: {
    create: defineServerMutator(ascentActionSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => createAscentRow(args, { ...ctx, db }))
      return data
    }),
    delete: defineServerMutator(removableRowArgs, async ({ args, ctx, tx }) => {
      const { removal } = await asCaller(tx, ctx, (db) => deleteAscentRow(args, { ...ctx, db }))
      await recordPlanned(tx, ctx, removal)
    }),
    update: defineServerMutator(updateAscentSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => updateAscentRow(args, { ...ctx, db }, refuseWithField))
      return data
    }),
  },
}
