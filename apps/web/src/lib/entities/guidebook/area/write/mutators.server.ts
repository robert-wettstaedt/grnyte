import * as z from '$lib/components/forms/validation/zod'
import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import { recordPlanned } from '$lib/entities/moderation/moderation/record/record.server'
import { refuseWhileRemoved } from '$lib/entities/moderation/moderation/removal/undo.server'
import { asCaller, asPrivileged, defineServerMutator, refuseWithField } from '$lib/sync/write/serverMutator.server'
import { updateAreaSchema } from '@grnyte/shared/entities/guidebook/area/schema'
import { deleteAreaRow, restoreAreaRow } from '../lifecycle/lifecycle.server'
import { addParkingRow, deleteParkingRow, restoreParkingRow } from '../lifecycle/parking.server'
import {
  addParkingSchema,
  createAreaSchema,
  mergeAreasSchema,
  moveAreasSchema,
  restoreAreaSchema,
  restoreParkingSchema,
} from '../model/dto'
import { planAreaMerge, repointAreaMerge } from '../restructure/merge.server'
import { moveAreasRow } from '../restructure/move.server'
import { createAreaRow, updateAreaRow } from './save.server'

export const areasServerMutatorDefs = {
  areas: {
    addParking: defineServerMutator(addParkingSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => addParkingRow(args, { ...ctx, db }, refuseWithField))
    }),
    create: defineServerMutator(createAreaSchema, async ({ args, ctx, tx }) => {
      // fallow-ignore-next-line code-duplication -- each entity's create and delete wiring, over its own schema and handler
      const { data } = await asCaller(tx, ctx, (db) => createAreaRow(args, { ...ctx, db }, refuseWithField))
      return data
    }),
    delete: defineServerMutator(removableRowArgs, async ({ args, ctx, tx }) => {
      const { data, removal } = await asCaller(tx, ctx, (db) => deleteAreaRow(args, { ...ctx, db }))
      await recordPlanned(tx, ctx, removal)
      return data
    }),
    deleteParking: defineServerMutator(z.object({ id: z.number() }), async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => deleteParkingRow(args, { ...ctx, db }))
      return data
    }),
    merge: defineServerMutator(mergeAreasSchema, async ({ args, ctx, tx }) => {
      const plan = await asCaller(tx, ctx, (db) => planAreaMerge(args, { ...ctx, db }, refuseWithField))
      if (plan != null) await asPrivileged(tx, (db) => repointAreaMerge(db, plan, ctx))
    }),
    move: defineServerMutator(moveAreasSchema, async ({ args, ctx, tx }) =>
      asCaller(tx, ctx, (db) => moveAreasRow(args, { ...ctx, db })),
    ),
    restore: defineServerMutator(restoreAreaSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => restoreAreaRow(args, { ...ctx, db }))
      if (args.mode === 'soft')
        await asPrivileged(tx, (db) => refuseWhileRemoved(db, 'area', data?.areaId ?? args.areaId))
      return data
    }),
    restoreParking: defineServerMutator(restoreParkingSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => restoreParkingRow(args, { ...ctx, db }))
    }),
    update: defineServerMutator(updateAreaSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => updateAreaRow(args, { ...ctx, db }, refuseWithField))
    }),
  },
}
