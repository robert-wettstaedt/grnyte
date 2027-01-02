import { listedFirst } from '#entities/guidebook/topo/order'
import { reorderToposSchema, saveTopoLinesSchema } from '#entities/guidebook/topo/schema'
import * as z from '#forms/zod'
import { placeKey, subjectKey } from '#queue/keys'
import { deviceNid, deviceRefs, markPending, nidOf, type QueueEntry } from '#queue/queue'
import { describeRow, onDevice } from '#queue/subject'
import { convertPathToPoints } from '#topo/path'

type StoredLine = { id: string; live: number; path: null | string; route_fk: null | number; top_type: string }

/** Saving a topo's lines joins the device queue: drawn, redrawn and erased lines show at once, the topo marked. */
export const topoLinesQueue: QueueEntry<z.input<typeof saveTopoLinesSchema>> = {
  apply: async (tx, args) => {
    const { changes, topoId } = z.parse(saveTopoLinesSchema, args)
    const nids = await routeNids(tx, changes)
    const { region_fk: regionFk } = await tx.get<{ region_fk: number }>('select region_fk from topos where nid = ?', [
      topoId,
    ])
    const existing = await tx.getAll<StoredLine>(
      `select t.id, t.path, t.route_fk, t.top_type,
          exists (select 1 from routes r where r.nid = t.route_fk and r.deleted_at is null) as live
         from topo_routes t where t.topo_fk = ?`,
      [topoId],
    )
    for (const change of changes) {
      const routeFk = typeof change.routeFk === 'string' ? (nids.get(change.routeFk) ?? 0) : change.routeFk
      await applyChange(
        tx,
        change.line,
        { regionFk, routeFk, topoId },
        existing.find((row) => row.route_fk === routeFk),
      )
    }
    await markPending(tx, 'topos', topoId)
  },
  changes: (args) => args.changes.map((change) => change.routeFk),
  describe: async (args, db) => {
    const block = await blockOf(db, args.topoId)
    return block == null ? undefined : describeRow(db, 'blocks', block, 'lines')
  },
  // A line on a route made offline goes down with the route.
  refersTo: (args) => deviceRefs(...args.changes.map((change) => change.routeFk)),
  reopen: async (args, db) => {
    const block = await blockOf(db, args.topoId)
    return block == null ? undefined : `/blocks/${block}/topos/edit?topo=${args.topoId}`
  },
  subject: (args) => subjectKey('topos', args.topoId),
}

type Tx = Parameters<QueueEntry<never>['apply']>[0]

/** The device serial of each route a change names by uuid. */
async function routeNids(tx: Tx, changes: { routeFk: number | string }[]) {
  const uuids = changes.flatMap((change) => (typeof change.routeFk === 'string' ? [change.routeFk] : []))
  if (uuids.length === 0) return new Map<string, number>()
  const rows = await tx.getAll<{ id: string; nid: number }>(
    `select id, nid from routes where id in (${uuids.map(() => '?').join(', ')})`,
    uuids,
  )
  return new Map(rows.map((row) => [row.id, row.nid]))
}

// The server's `visible`: an erase removes only a line the editor could see, on a live route.
const visible = (row: StoredLine) =>
  row.live === 1 && (row.path?.trim() ?? '') !== '' && convertPathToPoints(row.path!).length > 0

/** One route's change on the device: upsert its line, or erase a visible one. */
async function applyChange(
  tx: Tx,
  line: null | { path: string; topType: string },
  at: { regionFk: number; routeFk: number; topoId: number },
  row: StoredLine | undefined,
) {
  if (line == null) {
    if (row != null && visible(row)) await tx.execute('delete from topo_routes where id = ?', [row.id])
  } else if (row == null) {
    await tx.execute(
      // PowerSync adds uuid() (v4) to SQLite; the shared package has no `crypto`.
      'insert into topo_routes (id, nid, path, route_fk, topo_fk, top_type, region_fk) values (uuid(), ?, ?, ?, ?, ?, ?)',
      [deviceNid(), line.path, at.routeFk, at.topoId, line.topType, at.regionFk],
    )
  } else if (row.path !== line.path || row.top_type !== line.topType) {
    await tx.execute('update topo_routes set path = ?, top_type = ? where id = ?', [line.path, line.topType, row.id])
  }
}

const blockOf = async (db: Parameters<QueueEntry<never>['reopen']>[1], topoId: number) =>
  (await db.getOptional<{ block_fk: number }>('select block_fk from topos where nid = ?', [topoId]))?.block_fk

/** Deleting an own photo joins the device queue: it leaves the device with its lines at once. No `subject`: a line
 *  save queued before it is sent first and applies, then the delete takes the photo with its lines. */
export const topoDeleteQueue: QueueEntry<{ id: number }> = {
  apply: async (tx, { id }) => {
    await tx.execute('delete from topo_routes where topo_fk = ?', [id])
    await tx.execute('delete from topos where nid = ?', [id])
  },
  // The photo is gone from the device, so a refusal has no form to reopen.
  reopen: async () => undefined,
}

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
