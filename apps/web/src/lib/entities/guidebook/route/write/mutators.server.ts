import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import { recordPlanned } from '$lib/entities/moderation/moderation/record/record.server'
import { refuseWhileRemoved } from '$lib/entities/moderation/moderation/removal/undo.server'
import { asCaller, asPrivileged, defineServerMutator, refuseWithField } from '$lib/sync/write/serverMutator.server'
import {
  createRouteSchema,
  mergeRoutesSchema,
  moveRoutesSchema,
  updateRouteSchema,
} from '@grnyte/shared/entities/guidebook/route/schema'
import { restoreRouteSchema } from '../model/dto'
import { planRouteMerge, repointRouteMerge } from '../restructure/merge.server'
import { moveRoutesRow } from '../restructure/move.server'
import { deleteRouteRow, restoreRouteRow } from './lifecycle.server'
import { createRouteRow, updateRouteRow } from './save.server'

export const routesServerMutatorDefs = {
  routes: {
    create: defineServerMutator(createRouteSchema, async ({ args, ctx, tx }) => {
      // fallow-ignore-next-line code-duplication -- each entity's create and delete wiring, over its own schema and handler
      const { data } = await asCaller(tx, ctx, (db) => createRouteRow(args, { ...ctx, db }, refuseWithField))
      return data
    }),
    delete: defineServerMutator(removableRowArgs, async ({ args, ctx, tx }) => {
      const { data, removal } = await asCaller(tx, ctx, (db) => deleteRouteRow(args, { ...ctx, db }))
      await recordPlanned(tx, ctx, removal)
      return data
    }),
    merge: defineServerMutator(mergeRoutesSchema, async ({ args, ctx, tx }) => {
      const plan = await asCaller(tx, ctx, (db) => planRouteMerge(args, { ...ctx, db }, refuseWithField))
      if (plan != null) await asPrivileged(tx, (db) => repointRouteMerge(db, plan, ctx))
    }),
    move: defineServerMutator(moveRoutesSchema, async ({ args, ctx, tx }) =>
      asCaller(tx, ctx, (db) => moveRoutesRow(args, { ...ctx, db })),
    ),
    restore: defineServerMutator(restoreRouteSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => restoreRouteRow(args, { ...ctx, db }))
      if (args.mode === 'soft')
        await asPrivileged(tx, (db) => refuseWhileRemoved(db, 'route', data?.routeId ?? args.routeId))
      return data
    }),
    update: defineServerMutator(updateRouteSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => updateRouteRow(args, { ...ctx, db }, refuseWithField))
      return data
    }),
  },
}
