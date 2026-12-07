import * as z from '$lib/forms/zod'
import { deviceNid, markPending, subjectKey, writeEdit, type QueueEntry } from '$lib/powersync/queue'
import { describeRow, onDevice } from '$lib/powersync/subject'
import type { Transaction } from '@powersync/web'
import { setBlockLocationSchema, updateBlockSchema } from './dto'

/** Editing a block joins the device queue: its changes and pin show at once, the block marked until uploaded. */
export const blockQueue: QueueEntry<z.input<typeof updateBlockSchema>> = {
  apply: async (tx, args) => {
    const { description, estimated, id, lat, long, name, was = {} } = z.parse(updateBlockSchema, args)
    await writeEdit(tx, 'blocks', id!, { description: ['description', description || null], name: ['name', name] }, was)
    // The pin is one value, written whole when the form changed it.
    if ('pin' in was) {
      await writePin(tx, id!, lat == null || long == null ? null : { estimated, lat, long })
    }
  },
  describe: (args, db) => describeRow(db, 'blocks', args.id, 'edit'),
  reopen: async (args, db) => ((await onDevice(db, 'blocks', args.id)) ? `/blocks/${args.id}/edit` : undefined),
  subject: (args) => subjectKey('blocks', args.id),
}

/** The pin picker's move: the block's pin at once, a moved one keeping its estimate as the server does. */
export const blockLocationQueue: QueueEntry<z.input<typeof setBlockLocationSchema>> = {
  apply: async (tx, args) => {
    const { id, lat, long } = z.parse(setBlockLocationSchema, args)
    await markPending(tx, 'blocks', id)
    await writePin(tx, id, { lat, long })
  },
  describe: (args, db) => describeRow(db, 'blocks', args.id, 'edit'),
  reopen: async (args, db) => ((await onDevice(db, 'blocks', args.id)) ? `/blocks/${args.id}/edit` : undefined),
  subject: (args) => subjectKey('blocks', args.id),
}

/** As the server's `attachPin` / `movePin` / `removePin`: a first pin gets a device row the block points at. */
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
