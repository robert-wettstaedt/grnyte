import * as z from '$lib/components/forms/validation/zod'
import { mergeRoutesOnDevice } from '$lib/entities/device/deviceMerges'
import { areaChain, moveRoutesOnDevice } from '$lib/entities/device/deviceMoves'
import { deleteEntry, restoreEntry } from '$lib/entities/device/deviceRemoval'
import { createEntry, editEntry, mergeEntry, moveEntry } from '$lib/sync/powersync/queue/contract/subject'
import {
  callerUser,
  deviceNid,
  editedWords,
  nidOf,
  parentlessHref,
  rowWhere,
  writeEdit,
  type QueueEntry,
} from '$lib/sync/powersync/queue/queue'
import type { Transaction } from '@powersync/web'
import { areaIdsOf } from '../../area/model/areaIds'
import {
  createRouteSchema,
  climberKey as key,
  mergeRoutesSchema,
  moveRoutesSchema,
  updateRouteSchema,
} from '../model/dto'

type Args = z.input<typeof updateRouteSchema>

/** Editing a route joins the device queue: its changes show at once, the route marked until uploaded. */
export const routeQueue: QueueEntry<Args> = {
  apply: async (tx, args, account) => {
    const { id, was, ...value } = z.parse(updateRouteSchema, args)
    const routeId = await nidOf(tx, 'routes', id!)
    await writeEdit(
      tx,
      'routes',
      routeId,
      {
        description: ['description', value.description || null],
        firstAscentYear: ['first_ascent_year', value.firstAscentYear ?? null],
        gradeFk: ['grade_fk', value.gradeFk ?? null],
        name: ['name', value.name],
        rating: ['rating', value.rating ?? null],
      },
      was,
    )
    const { region_fk: regionFk } = await tx.get<{ region_fk: number }>('select region_fk from routes where nid = ?', [
      routeId,
    ])
    await applyTags(tx, routeId, regionFk, value.tags ?? [], was.tags)
    await applyClimbers(tx, routeId, regionFk, value.firstAscensionists, was.firstAscensionists, account)
  },
  ...editEntry('routes'),
  text: editedWords,
}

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

/** As {@link applyTags}, climbers matched by name with case ignored, as the server's `resolveFirstAscensionists`. */
// fallow-ignore-next-line complexity -- mirrors the server's climber resolution, covered by queue.server.test
async function applyClimbers(
  tx: Transaction,
  routeId: number,
  regionFk: number,
  next: { name: string; userFk?: null | number }[],
  base: undefined | { name: string }[],
  account: string,
) {
  if (base === undefined) return
  const linked = await tx.getAll<{ id: string; name: string; nid: number }>(
    `select link.id, fa.name, fa.nid from routes_to_first_ascensionists link
       join first_ascensionists fa on fa.nid = link.first_ascensionist_fk
      where link.route_fk = ?`,
    [routeId],
  )
  const from = base.map(key)
  const nextKeys = next.map(key)
  for (const row of linked.filter((row) => from.includes(key(row)) && !nextKeys.includes(key(row)))) {
    await tx.execute('delete from routes_to_first_ascensionists where id = ?', [row.id])
  }
  const caller = await tx.getOptional<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])
  for (const climber of next.filter((climber) => !from.includes(key(climber)))) {
    const claimed = caller != null && climber.userFk === caller.nid ? caller.nid : null
    const found = await tx.getOptional<{ nid: number }>(
      `select nid from first_ascensionists where region_fk = ? and (user_fk = ? or lower(name) = ?) order by user_fk is null`,
      [regionFk, claimed, key(climber)],
    )
    const faNid = found?.nid ?? deviceNid()
    if (found == null) {
      await tx.execute('insert into first_ascensionists (id, nid, name, region_fk, user_fk) values (?, ?, ?, ?, ?)', [
        crypto.randomUUID(),
        faNid,
        climber.name,
        regionFk,
        claimed,
      ])
    }
    if (linked.some((row) => row.nid === faNid)) continue
    await tx.execute(
      'insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk, region_fk) values (?, ?, ?, ?, ?)',
      [crypto.randomUUID(), deviceNid(), routeId, faNid, regionFk],
    )
  }
}

/** The edit's own adds and removes against `base`, the list the form loaded; `undefined` leaves the list untouched. */
async function applyTags(
  tx: Transaction,
  routeId: number,
  regionFk: number,
  next: string[],
  base: string[] | undefined,
) {
  if (base === undefined) return
  const stored = (
    await tx.getAll<{ tag_fk: string }>('select tag_fk from routes_to_tags where route_fk = ?', [routeId])
  ).map((row) => row.tag_fk)
  for (const tag of base.filter((tag) => !next.includes(tag))) {
    await tx.execute('delete from routes_to_tags where route_fk = ? and tag_fk = ?', [routeId, tag])
  }
  for (const tag of next.filter((tag) => !base.includes(tag) && !stored.includes(tag))) {
    await tx.execute('insert into routes_to_tags (id, route_fk, tag_fk, region_fk) values (?, ?, ?, ?)', [
      crypto.randomUUID(),
      routeId,
      tag,
      regionFk,
    ])
  }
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
