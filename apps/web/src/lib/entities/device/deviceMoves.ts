import { refreshDeviceAreaType } from '@grnyte/shared/queue/deviceRemoval'
import { nidOf, rowWhere } from '@grnyte/shared/queue/queue'
import { removedUuidSql } from '@grnyte/shared/queue/removedRows'
import type { AbstractPowerSyncDatabase, Transaction } from '@powersync/web'
import { areaIdsOf, areaToken } from '../guidebook/area/model/areaIds'
import { destinationOrder } from '../guidebook/block/order/order'

// A move's optimistic write, as the server's `moveAreasRow`, `moveBlocksRow` and `moveRoutesRow` write it;
// `deviceMoves.server.test.ts` holds each to its handler. Ids are args: a serial or a device uuid.

type Row = { nid: number; parent: null | number; uuid: string }

/** The area chain from the top down, as the server's `areaAncestry`. */
export async function areaChain(tx: Pick<Transaction, 'getOptional'>, areaNid: number) {
  const chain: number[] = []
  let current: null | number = areaNid
  while (current != null && !chain.includes(current)) {
    chain.unshift(current)
    const area: null | { parent_fk: null | number } = await tx.getOptional(
      'select parent_fk from areas where nid = ?',
      [current],
    )
    current = area?.parent_fk ?? null
  }
  return chain
}

async function rows(tx: Transaction, table: string, parent: string, ids: readonly (number | string)[]) {
  const found: Row[] = []
  for (const id of new Set(ids)) {
    const [where, value] = rowWhere(id)
    const row = await tx.getOptional<Row>(`select nid, uuid, ${parent} as parent from ${table} where ${where}`, [value])
    if (row != null && !found.some((one) => one.nid === row.nid)) found.push(row)
  }
  return found
}

const nidOrNull = (tx: Transaction, table: 'areas' | 'blocks', id: null | number | string) =>
  id == null ? null : nidOf(tx, table, id)

/** Each route `where` selects gets the chain of its block's area, as the server's `chainRoutes`. */
export async function rechain(tx: Transaction, where: string, params: unknown[]) {
  const routes = await tx.getAll<{ area: number; nid: number }>(
    `select r.nid, b.area_fk as area from routes r join blocks b on b.nid = r.block_fk where ${where}`,
    params,
  )
  for (const route of routes) {
    const chain = await areaChain(tx, route.area)
    await tx.execute('update routes set area_fks = ?, area_ids = ? where nid = ?', [
      JSON.stringify(chain),
      areaIdsOf(chain),
      route.nid,
    ])
  }
}

const inList = (nids: readonly unknown[]) => `(${nids.map(() => '?').join(', ')})`

/** Numbers `nids` from 0, writing only the blocks whose slot changed. */
export async function renumber(tx: Transaction, nids: readonly number[]) {
  for (const [order, nid] of nids.entries())
    await tx.execute('update blocks set "order" = ?1 where nid = ?2 and "order" is not ?1', [order, nid])
}

export const liveBlocksIn = async (tx: Transaction, area: number) =>
  (
    await tx.getAll<{ nid: number }>(
      'select nid from blocks where area_fk = ? and deleted_at is null order by "order", nid',
      [area],
    )
  ).map((row) => row.nid)

export async function moveAreasOnDevice(
  tx: Transaction,
  { areaIds, parentId }: { areaIds: readonly (number | string)[]; parentId: null | number | string },
) {
  const parent = await nidOrNull(tx, 'areas', parentId)
  const moving = (await rows(tx, 'areas', 'parent_fk', areaIds)).filter((row) => row.parent !== parent)
  if (moving.length === 0) return
  const nids = moving.map((row) => row.nid)
  await tx.execute(`update areas set parent_fk = ?, pending = 1 where nid in ${inList(nids)}`, [parent, ...nids])
  const parents = [...new Set([...moving.map((row) => row.parent), parent])].filter((nid) => nid != null)
  for (const nid of parents) await refreshDeviceAreaType(tx, nid)
  await rechain(tx, nids.map(() => 'instr(r.area_ids, ?) > 0').join(' or '), nids.map(areaToken))
}

export async function moveBlocksOnDevice(
  tx: Transaction,
  {
    areaId,
    blockIds,
    restoreOrder,
  }: { areaId: number | string; blockIds: readonly (number | string)[]; restoreOrder?: readonly (number | string)[] },
) {
  const area = (await nidOrNull(tx, 'areas', areaId))!
  const moving = (await rows(tx, 'blocks', 'area_fk', blockIds)).filter((row) => row.parent !== area)
  if (moving.length === 0) return
  const nids = moving.map((row) => row.nid)
  const staying = (await liveBlocksIn(tx, area)).filter((nid) => !nids.includes(nid))
  const restore = restoreOrder && (await rows(tx, 'blocks', 'area_fk', restoreOrder)).map((row) => row.nid)
  await tx.execute(`update blocks set area_fk = ?, pending = 1 where nid in ${inList(nids)}`, [area, ...nids])
  await renumber(tx, destinationOrder(staying, nids, restore))
  for (const source of new Set(moving.map((row) => row.parent!))) {
    await renumber(tx, await liveBlocksIn(tx, source))
    await refreshDeviceAreaType(tx, source)
  }
  await refreshDeviceAreaType(tx, area)
  await rechain(tx, `r.block_fk in ${inList(nids)}`, nids)
}

/** As the server's `recount_block_grade_counts`: live routes per grade id, `none` for ungraded, keys in jsonb's order. */
export async function recountGrades(tx: Transaction, blockNids: readonly number[]) {
  for (const nid of new Set(blockNids)) {
    await tx.execute(
      `update blocks set grade_counts = coalesce((
         select json_group_object(k, n) from (
           select coalesce(cast(user_grade_fk as text), 'none') as k, count(*) as n from routes
           where block_fk = ?1 and deleted_at is null group by 1 order by length(k), k)
       ), '{}') where nid = ?1`,
      [nid],
    )
  }
}

/** Lines a route move took off its old block's topos, kept so an Undo before upload can put them back. */
const movedLinesKey = (routeUuid: string) => `${routeUuid}:lines`

const keptLines = async (tx: Transaction, routeUuid: string) => {
  const kept = await tx.getOptional<{ rows: string }>('select rows from removed_rows where id = ?', [
    movedLinesKey(routeUuid),
  ])
  return kept == null ? null : (JSON.parse(kept.rows) as Record<string, unknown>[])
}

export async function moveRoutesOnDevice(
  tx: Transaction,
  { blockId, routeIds, undoes }: { blockId: number | string; routeIds: readonly (number | string)[]; undoes?: string },
) {
  const block = (await nidOrNull(tx, 'blocks', blockId))!
  const moving = (await rows(tx, 'routes', 'block_fk', routeIds)).filter((row) => row.parent !== block)
  if (moving.length === 0) return
  const nids = moving.map((row) => row.nid)
  for (const route of moving) {
    // An Undo before upload: the move it takes back is skipped, so the lines it took off come back.
    const kept = undoes == null ? null : await keptLines(tx, route.uuid)
    if (kept != null) {
      for (const line of kept) {
        const columns = Object.keys(line)
        await tx.execute(
          `insert or replace into topo_routes (${columns.map((name) => `"${name}"`).join(', ')})
           values (${columns.map(() => '?').join(', ')})`,
          columns.map((name) => line[name]),
        )
      }
      await tx.execute('delete from removed_rows where id = ?', [movedLinesKey(route.uuid)])
      continue
    }
    const lines = await tx.getAll<Record<string, unknown>>(
      `select tr.* from topo_routes tr join topos t on t.nid = tr.topo_fk
       where tr.route_fk = ? and t.block_fk is not ?`,
      [route.nid, block],
    )
    if (lines.length === 0) {
      // An older move's lines must not come back with this move's Undo.
      await tx.execute('delete from removed_rows where id = ?', [movedLinesKey(route.uuid)])
      continue
    }
    await tx.execute('insert or replace into removed_rows (id, created_at, rows) values (?, ?, ?)', [
      movedLinesKey(route.uuid),
      new Date().toISOString(),
      JSON.stringify(lines),
    ])
    await tx.execute(
      `delete from topo_routes where id in ${inList(lines)}`,
      lines.map((line) => line.id),
    )
  }
  await tx.execute(`update routes set block_fk = ?, pending = 1 where nid in ${inList(nids)}`, [block, ...nids])
  await rechain(tx, `r.nid in ${inList(nids)}`, nids)
  await recountGrades(tx, [block, ...moving.map((row) => row.parent!)])
}

const PARENTS = { areas: ['parent_fk', 'areas'], blocks: ['area_fk', 'areas'], routes: ['block_fk', 'blocks'] } as const

/** A move's ids as the device holds them, by uuid so a queued intent names rows made offline too, with each row's
 *  parent as the device shows it now (`was`): the server refuses a row someone moved first. */
type MoveNames<Parent> = {
  /** Whether an old parent is deleted on this device: no Undo can put its rows back. */
  gone: boolean
  ids: string[]
  orders: { areaId: string; order: string[] }[]
  to: Parent
  was: Record<string, Parent>
}
type Reader = Pick<AbstractPowerSyncDatabase, 'getAll' | 'getOptional'>

/** Blocks and routes always sit under a parent; an area may be top level. */
export async function moveNames(
  db: Reader,
  table: 'blocks' | 'routes',
  nids: readonly number[],
  to: number,
): Promise<MoveNames<number | string>>
export async function moveNames(
  db: Reader,
  table: 'areas',
  nids: readonly number[],
  to: null | number,
): Promise<MoveNames<null | number | string>>
export async function moveNames(
  db: Reader,
  table: keyof typeof PARENTS,
  nids: readonly number[],
  to: null | number,
): Promise<MoveNames<null | number | string>> {
  const [column, parents] = PARENTS[table]
  // A row undone alone sits under a deleted parent, which only that parent's delete still names.
  const rows = (
    await db.getAll<{ gone: number; nid: number; parent: null | string; uuid: string }>(
      `select r.nid, r.uuid, r.${column} is not null and p.nid is null as gone,
         coalesce(p.uuid, (${removedUuidSql(parents, `r.${column}`)})) as parent
       from ${table} r left join ${parents} p on p.nid = r.${column}
       where r.nid in ${inList(nids)}`,
      [...nids],
    )
  ).sort((a, b) => nids.indexOf(a.nid) - nids.indexOf(b.nid))
  const target =
    to == null ? null : await db.getOptional<{ uuid: string }>(`select uuid from ${parents} where nid = ?`, [to])
  // A block's Undo puts it back in its slot: each source area's order, by uuid, as the server answers by serial.
  const orders: { areaId: string; order: string[] }[] = []
  for (const areaId of table === 'blocks' ? new Set(rows.map((row) => row.parent!)) : []) {
    const order = await db.getAll<{ uuid: string }>(
      `select b.uuid from blocks b join areas a on a.nid = b.area_fk
       where a.uuid = ? and b.deleted_at is null order by b."order", b.nid`,
      [areaId],
    )
    orders.push({ areaId, order: order.map((row) => row.uuid) })
  }
  return {
    gone: rows.some((row) => row.gone === 1),
    ids: rows.map((row) => row.uuid),
    orders,
    to: to == null ? null : (target?.uuid ?? to),
    was: Object.fromEntries(rows.map((row) => [row.uuid, row.parent])),
  }
}
