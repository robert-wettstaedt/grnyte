import * as z from '$lib/components/forms/validation/zod'
import { mergeRoutesOnDevice } from '$lib/entities/device/deviceMerges'
import { areaChain, moveRoutesOnDevice } from '$lib/entities/device/deviceMoves'
import { applyClimbers } from '@grnyte/shared/entities/guidebook/route/climbers'
import { applyTags } from '@grnyte/shared/entities/guidebook/route/tags'
import { deleteEntry, restoreEntry } from '@grnyte/shared/queue/deviceRemoval'
import { callerUser, deviceNid, parentlessHref, rowWhere, type QueueEntry } from '@grnyte/shared/queue/queue'
import { createEntry, mergeEntry, moveEntry } from '@grnyte/shared/queue/subject'
import { areaIdsOf } from '../../area/model/areaIds'
import { createRouteSchema, mergeRoutesSchema, moveRoutesSchema } from '../model/dto'

/** Adding a route joins the device queue under its device id: on its block and under every area above it, marked. */
export const routeCreateQueue: QueueEntry<z.input<typeof createRouteSchema>> = {
  apply: async (tx, args, account) => {
    const value = z.parse(createRouteSchema, args)
    const uuid = value.uuid!
    const user = await callerUser(tx, account)
    const [where, id] = rowWhere(value.blockId)
    const block = await tx.get<{ area_fk: number; nid: number; region_fk: number }>(
      `select area_fk, nid, region_fk from blocks where ${where}`,
      [id],
    )
    // Saving again after a refusal reuses its id; the refused row and its links go first.
    const refused = await tx.getOptional<{ nid: number }>('select nid from routes where id = ? and pending = 1', [uuid])
    if (refused != null) {
      await tx.execute('delete from routes_to_tags where route_fk = ?', [refused.nid])
      await tx.execute('delete from routes_to_first_ascensionists where route_fk = ?', [refused.nid])
      await tx.execute('delete from routes where id = ?', [uuid])
    }
    const areaFks = await areaChain(tx, block.area_fk)
    const nid = deviceNid()
    await tx.execute(
      `insert into routes (id, uuid, nid, pending, area_fks, area_ids, block_fk, created_at, created_by, description,
         first_ascent_year, grade_fk, name, rating, region_fk, user_grade_fk, user_rating)
       values (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuid,
        uuid,
        nid,
        JSON.stringify(areaFks),
        areaIdsOf(areaFks),
        block.nid,
        new Date().toISOString(),
        user.nid,
        value.description || null,
        value.firstAscentYear ?? null,
        value.gradeFk ?? null,
        value.name,
        value.rating ?? null,
        block.region_fk,
        // With no ascents yet, the route's own grade and rating, as `recalcUserGradeAndRating`.
        value.gradeFk ?? null,
        value.rating ?? null,
      ],
    )
    await applyTags(tx, nid, block.region_fk, value.tags, [])
    await applyClimbers(tx, nid, block.region_fk, value.firstAscensionists, [], account)
  },
  ...createEntry('routes', 'blockId'),
  reopen: async ({ blockId }, db, field) =>
    field === 'blockId'
      ? parentlessHref(db, '/routes/add', { id: blockId, table: 'blocks' })
      : `/blocks/${blockId}/routes/add`,
}

export const routeDeleteQueue = deleteEntry('routes')
export const routeRestoreQueue = restoreEntry('routeId')

/** A route move joins the device queue: the routes show on their new block at once, marked until uploaded. */
export const routeMoveQueue: QueueEntry<z.input<typeof moveRoutesSchema>> = {
  apply: (tx, args) => moveRoutesOnDevice(tx, z.parse(moveRoutesSchema, args)),
  ...moveEntry('routes', 'routeIds', 'blockId'),
}

/** A merge joins the device queue: the survivor takes the source's rows at once, the source leaves, marked until
 *  uploaded. */
export const routeMergeQueue: QueueEntry<z.input<typeof mergeRoutesSchema>> = {
  apply: (tx, args) => mergeRoutesOnDevice(tx, z.parse(mergeRoutesSchema, args)),
  ...mergeEntry('routes'),
}
