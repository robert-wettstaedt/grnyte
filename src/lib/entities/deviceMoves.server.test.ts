/**
 * Each move's optimistic write against its server handler: one fixture on the throwaway DB, the maintainer's device
 * loaded from it, the move applied on both, then every synced column of the guidebook compared.
 */
import { reachable, sql } from '$lib/db/testDb'
import { areaMoveQueue } from '$lib/entities/area/queue'
import { blockMoveQueue, blockReorderQueue } from '$lib/entities/block/queue'
import { moveNames } from '$lib/entities/deviceMoves'
import { routeMoveQueue } from '$lib/entities/route/queue'
import { topoReorderQueue } from '$lib/entities/topo/queue'
import { loadDevice } from '$lib/powersync/evaluate.server'
import { deviceSchema } from '$lib/powersync/localTables'
import type { QueueEntry } from '$lib/powersync/queue'
import { useMaintainerRegion } from '$lib/remote/testRegion'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const fx = useMaintainerRegion('__device_moves__')
let dir: string
let device: PowerSyncDatabase
let server: PowerSyncDatabase
const at = { a: 0, b: 0, block: 0, line: 0, north: 0, south: 0, southBlock: 0, staying: 0 }

const open = async (name: string) => {
  const db = new PowerSyncDatabase({
    database: { dbFilename: `${name}.sqlite`, dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: deviceSchema,
  })
  await db.waitForReady()
  return db
}
const load = (db: PowerSyncDatabase) =>
  loadDevice(db, fx.user.authId, (table) => sql`select * from ${sql('public.' + table)}`)

/** What a device holds of this suite's region (other suites write theirs meanwhile), without the mark an optimistic
 *  write leaves. */
const guidebook = async (db: PowerSyncDatabase) => {
  const held: Record<string, unknown[]> = {}
  for (const table of ['areas', 'blocks', 'routes', 'topo_routes', 'topos']) {
    const rows = await db.getAll<Record<string, unknown>>(`select * from ${table} where region_fk = ? order by nid`, [
      fx.regionId,
    ])
    held[table] = rows.map(({ pending: _, ...row }) => row)
  }
  return held
}

async function bothMove<Args>(name: string, entry: QueueEntry<Args>, args: Args) {
  await load(device)
  await device.writeTransaction((tx) => entry.apply(tx, args, fx.user.authId))
  const result = await fx.client.push(name, args)
  expect(result.error).toBeUndefined()
  await load(server)
  expect(await guidebook(device)).toEqual(await guidebook(server))
}

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-device-moves-'))
  device = await open('device')
  server = await open('server')
  if (!reachable) return
  at.a = await fx.area('__dm_a__', 'area')
  at.b = await fx.area('__dm_b__', 'area')
  at.north = await fx.area('__dm_north__', 'sector', at.a)
  at.south = await fx.area('__dm_south__', 'sector', at.b)
  const block = async (name: string, area: number, order: number) =>
    (
      await sql<{ id: number }[]>`
        insert into public.blocks (name, area_fk, region_fk, created_by, "order")
        values (${name}, ${area}, ${fx.regionId}, ${fx.user.userId}, ${order}) returning id`
    )[0].id
  at.block = await block('__dm_n0__', at.north, 0)
  at.staying = await block('__dm_n1__', at.north, 1)
  await block('__dm_n2__', at.north, 2)
  at.southBlock = await block('__dm_s0__', at.south, 0)
  const chain = [at.a, at.north]
  for (const blockId of [at.block, at.staying]) {
    await sql`insert into public.routes (name, block_fk, region_fk, created_by, area_fks, area_ids)
      values ('__dm_route__', ${blockId}, ${fx.regionId}, ${fx.user.userId}, ${chain}, ${chain.map((id) => `^${id}$`).join(',')})`
  }
  const [route] = await sql<{ id: number }[]>`select id from public.routes where block_fk = ${at.staying}`
  at.line = route.id
  await sql`insert into public.files (id, region_fk, path, block_fk) values ('__dm_topo__', ${fx.regionId}, '/x', ${at.staying})`
  const [topo] = await sql<{ id: number }[]>`
    insert into public.topos (region_fk, block_fk, file_fk) values (${fx.regionId}, ${at.staying}, '__dm_topo__') returning id`
  await sql`insert into public.topo_routes (region_fk, top_type, topo_fk, route_fk, path)
    values (${fx.regionId}, 'start', ${topo.id}, ${route.id}, 'M0 0')`
})

afterAll(async () => {
  await device.close()
  await server.close()
  rmSync(dir, { force: true, recursive: true })
})

describe.skipIf(!reachable)('a move on the device and on the server', () => {
  it('moves a route off a block with a topo line', async () => {
    await bothMove('routes.move', routeMoveQueue, { blockId: at.southBlock, knownTopoLines: 1, routeIds: [at.line] })
  })

  it('moves a block to another sector, both sectors renumbered and its routes rechained', async () => {
    await bothMove('blocks.move', blockMoveQueue, { areaId: at.south, blockIds: [at.block] })
  })

  it('puts a block back in its old slot on Undo', async () => {
    const [n2] = await sql<{ id: number }[]>`select id from public.blocks where name = '__dm_n2__'`
    const restoreOrder = [at.block, at.staying, n2.id]
    await bothMove('blocks.move', blockMoveQueue, { areaId: at.north, blockIds: [at.block], restoreOrder })
    expect(await device.getAll('select nid from blocks where area_fk = ? order by "order"', [at.north])).toEqual(
      restoreOrder.map((nid) => ({ nid })),
    )
  })

  it('moves the block out again', async () => {
    await bothMove('blocks.move', blockMoveQueue, { areaId: at.south, blockIds: [at.block] })
  })

  it('moves a sector under another area, every route beneath rechained', async () => {
    await bothMove('areas.move', areaMoveQueue, { areaIds: [at.north], parentId: at.b })
  })

  it('empties an area by its last move, which loses its type', async () => {
    await bothMove('areas.move', areaMoveQueue, { areaIds: [at.south], parentId: null })
  })

  it("names a move by uuid in the order selected, with each row's parent as the device shows it", async () => {
    await load(device)
    const uuid = async (table: string, id: number) =>
      (await sql<{ uuid: string }[]>`select uuid from ${sql('public.' + table)} where id = ${id}`)[0].uuid

    const names = await moveNames(device, 'blocks', [at.staying, at.block], at.south)

    const [n1, n2, s0] = await sql<{ uuid: string }[]>`
      select uuid from public.blocks where name in ('__dm_n1__', '__dm_n2__', '__dm_s0__') order by name`
    expect(names).toEqual({
      ids: [await uuid('blocks', at.staying), await uuid('blocks', at.block)],
      orders: [
        { areaId: await uuid('areas', at.north), order: [n1.uuid, n2.uuid] },
        { areaId: await uuid('areas', at.south), order: [s0.uuid, await uuid('blocks', at.block)] },
      ],
      to: await uuid('areas', at.south),
      was: {
        [await uuid('blocks', at.block)]: await uuid('areas', at.south),
        [await uuid('blocks', at.staying)]: await uuid('areas', at.north),
      },
    })
  })

  it('puts back on the device what a move undone before upload took, as the server never saw it', async () => {
    const [route] = await sql<{ id: number; uuid: string }[]>`
      with recursive up (id, parent, depth) as (
        select id, parent_fk, 0 from public.areas where id = (select area_fk from public.blocks where id = ${at.staying})
        union all select a.id, a.parent_fk, depth + 1 from public.areas a join up on a.id = up.parent),
      chain as (select array_agg(id order by depth desc) as fks from up)
      insert into public.routes (name, block_fk, region_fk, created_by, area_fks, area_ids)
      select '__dm_undo__', ${at.staying}, ${fx.regionId}, ${fx.user.userId}, fks,
        (select string_agg('^' || f || '$', ',' order by o) from unnest(fks) with ordinality as t (f, o))
      from chain returning id, uuid`
    await sql`insert into public.topo_routes (region_fk, top_type, topo_fk, route_fk, path)
      select ${fx.regionId}, 'start', id, ${route.id}, 'M1 1' from public.topos where block_fk = ${at.staying}`
    await load(device)
    await load(server)
    const blockUuid = async (nid: number) =>
      (await device.get<{ uuid: string }>('select uuid from blocks where nid = ?', [nid])).uuid
    const away = { blockId: at.southBlock, knownTopoLines: 1, routeIds: [route.uuid] }
    await device.writeTransaction((tx) => routeMoveQueue.apply(tx, away, fx.user.authId))
    expect(await device.getAll('select 1 from topo_routes where route_fk = ?', [route.id])).toHaveLength(0)

    const back = { blockId: await blockUuid(at.staying), knownTopoLines: 0, routeIds: [route.uuid], undoes: 'w1' }
    await device.writeTransaction((tx) => routeMoveQueue.apply(tx, back, fx.user.authId))

    expect(await device.getAll('select 1 from topo_routes where route_fk = ?', [route.id])).toHaveLength(1)
    expect(await guidebook(device)).toEqual(await guidebook(server))
  })

  it('reorders part of an area, the named blocks in the slots they held', async () => {
    await sql`insert into public.blocks (name, area_fk, region_fk, created_by, "order")
      values ('__dm_n3__', ${at.north}, ${fx.regionId}, ${fx.user.userId}, 9)`
    const blocks = await sql<{ id: number }[]>`
      select id from public.blocks where area_fk = ${at.north} and deleted_at is null order by "order", id`
    const [, second, third] = blocks.map((row) => row.id)
    await bothMove('blocks.reorder', blockReorderQueue, { areaId: at.north, orderedIds: [third, second] })
  })

  it('reorders the photos of a block, ties in their stored order', async () => {
    const topos: number[] = []
    for (const file of ['__dm_topo2__', '__dm_topo3__']) {
      await sql`insert into public.files (id, region_fk, path, block_fk) values (${file}, ${fx.regionId}, '/y', ${at.staying})`
      const [row] = await sql<{ id: number }[]>`
        insert into public.topos (region_fk, block_fk, file_fk) values (${fx.regionId}, ${at.staying}, ${file}) returning id`
      topos.push(row.id)
    }
    const topo = { id: topos[1] }
    await sql`update public.topos set "order" = 0 where block_fk = ${at.staying}`
    await bothMove('topos.reorder', topoReorderQueue, { blockId: at.staying, orderedIds: [topo.id] })
  })
})
