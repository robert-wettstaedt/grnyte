import { writePin } from '#entities/guidebook/block/pin'
import { createBlockSchema, updateBlockSchema } from '#entities/guidebook/block/schema'
import * as z from '#forms/zod'
import { deleteEntry, refreshDeviceAreaType, restoreEntry } from '#queue/deviceRemoval'
import {
  callerUser,
  deviceNid,
  editedWords,
  nidOf,
  parentlessHref,
  rowWhere,
  writeEdit,
  type QueueEntry,
} from '#queue/queue'
import { createEntry, editEntry } from '#queue/subject'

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
