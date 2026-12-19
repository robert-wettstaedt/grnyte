import * as z from '$lib/forms/zod'
import {
  callerUser,
  deviceNid,
  editedWords,
  markPending,
  nidOf,
  parentlessHref,
  rowWhere,
  writeEdit,
  type QueueEntry,
} from '$lib/powersync/queue'
import { createEntry, editEntry, moveEntry } from '$lib/powersync/subject'
import type { Transaction } from '@powersync/web'
import { moveBlocksOnDevice } from '../deviceMoves'
import { deleteEntry, refreshDeviceAreaType, restoreEntry } from '../deviceRemoval'
import { createBlockSchema, moveBlocksSchema, setBlockGeolocationSchema, updateBlockSchema } from './dto'

/** Editing a block joins the device queue: its changes and pin show at once, the block marked until uploaded. */
export const blockQueue: QueueEntry<z.input<typeof updateBlockSchema>> = {
  apply: async (tx, args) => {
    const { description, estimated, id, lat, long, name, was = {} } = z.parse(updateBlockSchema, args)
    await writeEdit(tx, 'blocks', id!, { description: ['description', description || null], name: ['name', name] }, was)
    // The pin is one value, written whole when the form changed it.
    if ('pin' in was) {
      await writePin(tx, await nidOf(tx, 'blocks', id!), lat == null || long == null ? null : { estimated, lat, long })
    }
  },
  ...editEntry('blocks'),
  text: editedWords,
}

/** The pin picker's move: the block's pin at once, a moved one keeping its estimate as the server does. */
export const blockGeolocationQueue: QueueEntry<z.input<typeof setBlockGeolocationSchema>> = {
  apply: async (tx, args) => {
    const { id, lat, long } = z.parse(setBlockGeolocationSchema, args)
    await markPending(tx, 'blocks', id)
    await writePin(tx, await nidOf(tx, 'blocks', id), { lat, long })
  },
  ...editEntry('blocks'),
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
    return `/areas/${areaId}/blocks/add${pin == null ? '' : `?${new URLSearchParams(pin)}`}`
  },
}

/** As the server's `attachGeolocation` / `moveGeolocation` / `removeGeolocation`: a first pin gets a device row the block points at. */
async function writePin(
  tx: Transaction,
  blockId: number,
  pin: null | { estimated?: boolean; lat: number; long: number },
) {
  const block = await tx.get<{ geolocation_fk: null | number; region_fk: number }>(
    'select geolocation_fk, region_fk from blocks where nid = ?',
    [blockId],
  )
  if (pin == null) {
    if (block.geolocation_fk == null) return
    await tx.execute('update blocks set geolocation_fk = null where nid = ?', [blockId])
    await tx.execute('delete from geolocations where nid = ?', [block.geolocation_fk])
  } else if (block.geolocation_fk == null) {
    const nid = deviceNid()
    await tx.execute(
      'insert into geolocations (id, nid, block_fk, estimated, lat, long, region_fk) values (?, ?, ?, ?, ?, ?, ?)',
      [crypto.randomUUID(), nid, blockId, pin.estimated ? 1 : 0, pin.lat, pin.long, block.region_fk],
    )
    await tx.execute('update blocks set geolocation_fk = ? where nid = ?', [nid, blockId])
  } else {
    await tx.execute('update geolocations set lat = ?, long = ?, estimated = coalesce(?, estimated) where nid = ?', [
      pin.lat,
      pin.long,
      pin.estimated == null ? null : Number(pin.estimated),
      block.geolocation_fk,
    ])
  }
}

export const blockDeleteQueue = deleteEntry('blocks')
export const blockRestoreQueue = restoreEntry('blockId')

/** A block move joins the device queue: the blocks show last in their new area at once, marked until uploaded. */
export const blockMoveQueue: QueueEntry<z.input<typeof moveBlocksSchema>> = {
  apply: (tx, args) => moveBlocksOnDevice(tx, z.parse(moveBlocksSchema, args)),
  ...moveEntry('blocks', 'blockIds', 'areaId'),
}
