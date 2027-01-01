import { mergeBlocksOnDevice } from '#entities/device/deviceMerges'
import { moveBlocksOnDevice, renumber } from '#entities/device/deviceMoves'
import { reorderedSlots } from '#entities/guidebook/block/order'
import { writePin } from '#entities/guidebook/block/pin'
import {
  createBlockSchema,
  mergeBlocksSchema,
  moveBlocksSchema,
  reorderBlocksSchema,
  setBlockGeolocationSchema,
  updateBlockSchema,
} from '#entities/guidebook/block/schema'
import * as z from '#forms/zod'
import { deleteEntry, refreshDeviceAreaType, restoreEntry } from '#queue/deviceRemoval'
import { placeKey } from '#queue/keys'
import {
  callerUser,
  deviceNid,
  deviceRefs,
  editedWords,
  markPending,
  nidOf,
  parentlessHref,
  rowWhere,
  writeEdit,
  type QueueEntry,
} from '#queue/queue'
import { createEntry, describeRow, editEntry, mergeEntry, moveEntry, onDevice } from '#queue/subject'

type Args = z.input<typeof updateBlockSchema>

/** Editing a block joins the device queue: its changes and pin show at once, the block marked until uploaded. */
export const blockQueue: QueueEntry<Args> = {
  apply: async (tx, args) => {
    const { description, estimated, id, lat, long, name, was } = z.parse(updateBlockSchema, args)
    await writeEdit(tx, 'blocks', id!, { description: ['description', description || null], name: ['name', name] }, was)
    // The pin is one value, written whole when the form changed it.
    if ('pin' in was) {
      await writePin(tx, await nidOf(tx, 'blocks', id!), lat == null || long == null ? null : { estimated, lat, long })
    }
  },
  ...editEntry('blocks'),
  text: editedWords,
}

/** Adding a block joins the device queue under its device id: last in its sector, pinned, marked. */
export const blockCreateQueue: QueueEntry<z.input<typeof createBlockSchema>> = {
  apply: async (tx, args, account) => {
    const value = z.parse(createBlockSchema, args)
    const uuid = value.uuid!
    const user = await callerUser(tx, account)
    const [where, id] = rowWhere(value.areaId)
    const area = await tx.get<{ nid: number; region_fk: number }>(`select nid, region_fk from areas where ${where}`, [
      id,
    ])
    // Saving again after a refusal reuses its id; the refused row stays until the next checkpoint.
    await tx.execute('delete from blocks where id = ? and pending = 1', [uuid])
    const nid = deviceNid()
    await tx.execute(
      `insert into blocks (id, uuid, nid, pending, area_fk, created_at, created_by, description, name, "order", region_fk)
       values (?, ?, ?, 1, ?, ?, ?, ?, ?, (select count(*) from blocks where area_fk = ? and deleted_at is null), ?)`,
      [
        uuid,
        uuid,
        nid,
        area.nid,
        new Date().toISOString(),
        user.nid,
        value.description || null,
        value.name,
        area.nid,
        area.region_fk,
      ],
    )
    if (value.lat != null && value.long != null)
      await writePin(tx, nid, { estimated: value.estimated, lat: value.lat, long: value.long })
    await refreshDeviceAreaType(tx, area.nid)
  },
  ...createEntry('blocks', 'areaId'),
  reopen: async ({ areaId, lat, long }, db, field) => {
    const pin = lat && long ? { lat: String(lat), long: String(long) } : undefined
    if (field === 'areaId') return parentlessHref(db, '/blocks/add', { id: areaId, table: 'areas' }, pin)
    return `/areas/${areaId}/blocks/add${pin == null ? '' : `?lat=${encodeURIComponent(pin.lat)}&long=${encodeURIComponent(pin.long)}`}`
  },
}

export const blockDeleteQueue = deleteEntry('blocks')
export const blockRestoreQueue = restoreEntry('blockId')

/** The pin picker's move: the block's pin at once, a moved one keeping its estimate as the server does. */
export const blockGeolocationQueue: QueueEntry<z.input<typeof setBlockGeolocationSchema>> = {
  apply: async (tx, args) => {
    const { id, lat, long } = z.parse(setBlockGeolocationSchema, args)
    await markPending(tx, 'blocks', id)
    await writePin(tx, await nidOf(tx, 'blocks', id), { lat, long })
  },
  ...editEntry('blocks'),
}

/** A block move joins the device queue: the blocks show last in their new area at once, marked until uploaded. */
export const blockMoveQueue: QueueEntry<z.input<typeof moveBlocksSchema>> = {
  apply: (tx, args) => moveBlocksOnDevice(tx, z.parse(moveBlocksSchema, args)),
  ...moveEntry('blocks', 'blockIds', 'areaId'),
}

type Reorder = z.input<typeof reorderBlocksSchema>

/** A block reorder joins the device queue: the area shows its new order at once, marked until uploaded. */
export const blockReorderQueue: QueueEntry<Reorder> = {
  apply: async (tx, args) => {
    const { areaId, orderedIds } = z.parse(reorderBlocksSchema, args)
    const area = await nidOf(tx, 'areas', areaId)
    const stored = await tx.getAll<{ nid: number; uuid: string }>(
      'select nid, uuid from blocks where area_fk = ? and deleted_at is null order by "order", nid',
      [area],
    )
    const nid = new Map<number | string, number>(
      stored.flatMap((row) => [[row.nid, row.nid] as const, [row.uuid, row.nid] as const]),
    )
    const after = reorderedSlots(
      stored.map((row) => row.nid),
      orderedIds.flatMap((id) => nid.get(id) ?? []),
    )
    await renumber(tx, after)
    await markPending(tx, 'areas', area)
  },
  changes: (args) => args.orderedIds,
  describe: (args, db) => describeRow(db, 'areas', args.areaId, 'reorder'),
  places: (args) => [placeKey('areas', args.areaId), ...args.orderedIds.map((id) => placeKey('blocks', id))],
  refersTo: (args) => deviceRefs(args.areaId, ...args.orderedIds),
  reopen: async (args, db) =>
    (await onDevice(db, 'areas', args.areaId)) ? `/areas/${args.areaId}/blocks/order` : undefined,
}

/** A merge joins the device queue: the survivor takes the source's rows at once, the source leaves, marked until
 *  uploaded. */
export const blockMergeQueue: QueueEntry<z.input<typeof mergeBlocksSchema>> = {
  apply: (tx, args) => mergeBlocksOnDevice(tx, z.parse(mergeBlocksSchema, args)),
  ...mergeEntry('blocks'),
}
