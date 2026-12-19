import { placeKey, subjectKey } from '$lib/entities/subject'
import * as z from '$lib/forms/zod'
import { deviceNid, deviceRefs, markPending, nidOf, type QueueEntry } from '$lib/powersync/queue'
import { describeRow, onDevice } from '$lib/powersync/subject'
import { reorderToposSchema, saveTopoLinesSchema } from './dto'
import { convertPathToPoints } from './mapper'
import { listedFirst } from './order'

type StoredLine = { id: string; live: number; path: null | string; route_fk: null | number; top_type: string }

/** Saving a topo's lines joins the device queue: drawn, redrawn and erased lines show at once, the topo marked. */
export const topoLinesQueue: QueueEntry<z.input<typeof saveTopoLinesSchema>> = {
  apply: async (tx, args) => {
    const parsed = z.parse(saveTopoLinesSchema, args)
    const { topoId } = parsed
    // Lines name their route by uuid; the device's rows join on its serial.
    const uuids = parsed.lines.flatMap((line) => (typeof line.routeFk === 'string' ? [line.routeFk] : []))
    const nids = new Map(
      uuids.length === 0
        ? []
        : (
            await tx.getAll<{ id: string; nid: number }>(
              `select id, nid from routes where id in (${uuids.map(() => '?').join(', ')})`,
              uuids,
            )
          ).map((row) => [row.id, row.nid]),
    )
    const lines = parsed.lines.map((line) => ({
      ...line,
      routeFk: typeof line.routeFk === 'string' ? (nids.get(line.routeFk) ?? 0) : line.routeFk,
    }))
    const { region_fk: regionFk } = await tx.get<{ region_fk: number }>('select region_fk from topos where nid = ?', [
      topoId,
    ])
    const existing = await tx.getAll<StoredLine>(
      `select t.id, t.path, t.route_fk, t.top_type,
          exists (select 1 from routes r where r.nid = t.route_fk and r.deleted_at is null) as live
         from topo_routes t where t.topo_fk = ?`,
      [topoId],
    )
    for (const line of lines) {
      const row = existing.find((stored) => stored.route_fk === line.routeFk)
      if (row == null) {
        await tx.execute(
          'insert into topo_routes (id, nid, path, route_fk, topo_fk, top_type, region_fk) values (?, ?, ?, ?, ?, ?, ?)',
          [crypto.randomUUID(), deviceNid(), line.path, line.routeFk, topoId, line.topType, regionFk],
        )
      } else if (row.path !== line.path || row.top_type !== line.topType) {
        await tx.execute('update topo_routes set path = ?, top_type = ? where id = ?', [
          line.path,
          line.topType,
          row.id,
        ])
      }
    }
    // The server's `erased()`: only a line the editor could see, on a live route, left out of the save.
    const visible = (row: StoredLine) =>
      row.route_fk != null &&
      row.live === 1 &&
      (row.path?.trim() ?? '') !== '' &&
      convertPathToPoints(row.path!).length > 0
    for (const row of existing.filter((row) => visible(row) && !lines.some((line) => line.routeFk === row.route_fk))) {
      await tx.execute('delete from topo_routes where id = ?', [row.id])
    }
    await markPending(tx, 'topos', topoId)
  },
  describe: async (args, db) => {
    const block = await blockOf(db, args.topoId)
    return block == null ? undefined : describeRow(db, 'blocks', block, 'lines')
  },
  // A line on a route made offline goes down with the route.
  refersTo: (args) => deviceRefs(...args.lines.map((line) => line.routeFk), ...(args.touched ?? [])),
  reopen: async (args, db) => {
    const block = await blockOf(db, args.topoId)
    return block == null ? undefined : `/blocks/${block}/topos/edit?topo=${args.topoId}`
  },
  subject: (args) => subjectKey('topos', args.topoId),
}

const blockOf = async (db: Parameters<QueueEntry<never>['reopen']>[1], topoId: number) =>
  (await db.getOptional<{ block_fk: number }>('select block_fk from topos where nid = ?', [topoId]))?.block_fk

type Reorder = z.input<typeof reorderToposSchema>

/** A topo reorder joins the device queue: the block's photos show in their new order at once, marked until uploaded. */
export const topoReorderQueue: QueueEntry<Reorder> = {
  apply: async (tx, args) => {
    const { blockId, orderedIds } = z.parse(reorderToposSchema, args)
    const block = await nidOf(tx, 'blocks', blockId)
    const own = (
      await tx.getAll<{ nid: number }>('select nid from topos where block_fk = ? order by "order", nid', [block])
    ).map((row) => row.nid)
    for (const [order, topo] of listedFirst(own, orderedIds).entries()) {
      await tx.execute('update topos set "order" = ? where nid = ?', [order, topo])
    }
    await markPending(tx, 'blocks', block)
  },
  describe: (args, db) => describeRow(db, 'blocks', args.blockId, 'reorder'),
  places: (args) => [placeKey('blocks', args.blockId), ...args.orderedIds.map((id) => placeKey('topos', id))],
  refersTo: (args) => deviceRefs(args.blockId),
  reopen: async (args, db) =>
    (await onDevice(db, 'blocks', args.blockId)) ? `/blocks/${args.blockId}/topos/edit` : undefined,
}
