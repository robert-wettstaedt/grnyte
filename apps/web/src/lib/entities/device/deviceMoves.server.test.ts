import { orderFingerprint } from '$lib/components/forms/seed/fingerprint'
import { moveTopoLines } from '$lib/entities/guidebook/route/model/offBlockLines'
import { offBlockLinesFingerprint } from '$lib/entities/guidebook/topo/editor/fingerprint'
/**
 * Each move's optimistic write against its server handler: one fixture on the throwaway DB, the maintainer's device
 * loaded from it, the move applied on both, then every synced column of the guidebook compared.
 */
import { reachable, sql } from '$lib/infra/db/connection/testDb'
import { useMaintainerRegion } from '$lib/infra/remote/harness/testRegion'
import { moveNames } from '@grnyte/shared/entities/device/deviceMoves'
import { areaMoveQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { blockMoveQueue, blockReorderQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { routeMoveQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import { topoReorderQueue } from '@grnyte/shared/entities/guidebook/topo/queue'
import { beforeAll, describe, expect, it } from 'vitest'
import { deviceParity } from './deviceParity.fixture'

const fx = useMaintainerRegion('__device_moves__')
const at = { a: 0, b: 0, block: 0, line: 0, north: 0, south: 0, southBlock: 0, staying: 0 }

const {
  both: bothMove,
  dbs,
  held: guidebook,
  load,
} = deviceParity(fx, ['areas', 'blocks', 'routes', 'topo_routes', 'topos'])

beforeAll(async () => {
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

const NO_LINES = offBlockLinesFingerprint([])

/** The fingerprint of the topo lines these routes lose on a move to `blockId`, read off a device loaded now. */
async function linesLost(routeIds: number[], blockId: number) {
  await load(dbs.device)
  return moveTopoLines(dbs.device, routeIds, blockId)
}

/** Each row's parent as stored now, keyed by its serial: what a device that showed it there sends as `was`. */
async function parents(table: 'areas' | 'blocks' | 'routes', column: string, ids: number[]) {
  const rows = await sql<{ id: number; parent: null | number }[]>`
    select id, ${sql(column)} as parent from ${sql('public.' + table)} where id in ${sql(ids)}`
  return Object.fromEntries(rows.map((row) => [row.id, row.parent]))
}

describe.skipIf(!reachable)('a move on the device and on the server', () => {
  it('moves a route off a block with a topo line', async () => {
    await bothMove('routes.move', routeMoveQueue, {
      blockId: at.southBlock,
      routeIds: [at.line],
      topoLines: await linesLost([at.line], at.southBlock),
      was: (await parents('routes', 'block_fk', [at.line])) as Record<string, number>,
    })
  })

  it('moves a block to another sector, both sectors renumbered and its routes rechained', async () => {
    await bothMove('blocks.move', blockMoveQueue, {
      areaId: at.south,
      blockIds: [at.block],
      was: (await parents('blocks', 'area_fk', [at.block])) as Record<string, number>,
    })
  })

  it('puts a block back in its old slot on Undo', async () => {
    const [n2] = await sql<{ id: number }[]>`select id from public.blocks where name = '__dm_n2__'`
    const restoreOrder = [at.block, at.staying, n2.id]
    const was = (await parents('blocks', 'area_fk', [at.block])) as Record<string, number>
    await bothMove('blocks.move', blockMoveQueue, { areaId: at.north, blockIds: [at.block], restoreOrder, was })
    expect(await dbs.device.getAll('select nid from blocks where area_fk = ? order by "order"', [at.north])).toEqual(
      restoreOrder.map((nid) => ({ nid })),
    )
  })

  it('moves the block out again', async () => {
    const was = (await parents('blocks', 'area_fk', [at.block])) as Record<string, number>
    await bothMove('blocks.move', blockMoveQueue, { areaId: at.south, blockIds: [at.block], was })
  })

  it('moves a sector under another area, every route beneath rechained', async () => {
    const was = await parents('areas', 'parent_fk', [at.north])
    await bothMove('areas.move', areaMoveQueue, { areaIds: [at.north], parentId: at.b, was })
  })

  it('empties an area by its last move, which loses its type', async () => {
    const was = await parents('areas', 'parent_fk', [at.south])
    await bothMove('areas.move', areaMoveQueue, { areaIds: [at.south], parentId: null, was })
  })

  it("names a move by uuid in the order selected, with each row's parent as the device shows it", async () => {
    await load(dbs.device)
    const uuid = async (table: string, id: number) =>
      (await sql<{ uuid: string }[]>`select uuid from ${sql('public.' + table)} where id = ${id}`)[0].uuid

    const names = await moveNames(dbs.device, 'blocks', [at.staying, at.block], at.south)

    const [n1, n2, s0] = await sql<{ uuid: string }[]>`
      select uuid from public.blocks where name in ('__dm_n1__', '__dm_n2__', '__dm_s0__') order by name`
    expect(names).toEqual({
      gone: false,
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

  const linedRoute = async (name: string) => {
    const [route] = await sql<{ id: number; uuid: string }[]>`
      with recursive up (id, parent, depth) as (
        select id, parent_fk, 0 from public.areas where id = (select area_fk from public.blocks where id = ${at.staying})
        union all select a.id, a.parent_fk, depth + 1 from public.areas a join up on a.id = up.parent),
      chain as (select array_agg(id order by depth desc) as fks from up)
      insert into public.routes (name, block_fk, region_fk, created_by, area_fks, area_ids)
      select ${name}, ${at.staying}, ${fx.regionId}, ${fx.user.userId}, fks,
        (select string_agg('^' || f || '$', ',' order by o) from unnest(fks) with ordinality as t (f, o))
      from chain returning id, uuid`
    await sql`insert into public.topo_routes (region_fk, top_type, topo_fk, route_fk, path)
      select ${fx.regionId}, 'start', id, ${route.id}, 'M1 1' from public.topos where block_fk = ${at.staying}`
    await load(dbs.device)
    await load(dbs.server)
    return route
  }

  it('puts back on the device what a move undone before upload took, as the server never saw it', async () => {
    const route = await linedRoute('__dm_undo__')
    const blockUuid = async (nid: number) =>
      (await dbs.device.get<{ uuid: string }>('select uuid from blocks where nid = ?', [nid])).uuid
    const blockUuid2 = async (id: number) =>
      (await sql<{ uuid: string }[]>`select uuid from public.blocks where id = ${id}`)[0].uuid
    const away = {
      blockId: at.southBlock,
      routeIds: [route.uuid],
      topoLines: await linesLost([route.id], at.southBlock),
      was: { [route.uuid]: await blockUuid2(at.staying) },
    }
    await dbs.device.writeTransaction((tx) => routeMoveQueue.apply(tx, away, fx.user.authId))
    expect(await dbs.device.getAll('select 1 from topo_routes where route_fk = ?', [route.id])).toHaveLength(0)

    const back = {
      blockId: await blockUuid(at.staying),
      routeIds: [route.uuid],
      topoLines: NO_LINES,
      undoes: 'w1',
      was: { [route.uuid]: await blockUuid(at.southBlock) },
    }
    await dbs.device.writeTransaction((tx) => routeMoveQueue.apply(tx, back, fx.user.authId))

    expect(await dbs.device.getAll('select 1 from topo_routes where route_fk = ?', [route.id])).toHaveLength(1)
    expect(await guidebook(dbs.device)).toEqual(await guidebook(dbs.server))
  })

  it('keeps a lined move s lines away from the Undo of a later move that took none', async () => {
    const route = await linedRoute('__dm_undo2__')
    const lines = () => dbs.device.getAll('select 1 from topo_routes where route_fk = ?', [route.id])
    const move = async (blockId: number, undoes?: string) => {
      const was = await dbs.device.get<{ uuid: string }>(
        'select b.uuid from routes r join blocks b on b.nid = r.block_fk where r.uuid = ?',
        [route.uuid],
      )
      const args = { blockId, routeIds: [route.uuid], topoLines: NO_LINES, undoes, was: { [route.uuid]: was.uuid } }
      await dbs.device.writeTransaction((tx) => routeMoveQueue.apply(tx, args, fx.user.authId))
    }
    await move(at.southBlock)
    await move(at.block)
    await move(at.southBlock, 'w2')

    expect(await lines()).toHaveLength(0)
  })

  it('reorders part of an area, the named blocks in the slots they held', async () => {
    await sql`insert into public.blocks (name, area_fk, region_fk, created_by, "order")
      values ('__dm_n3__', ${at.north}, ${fx.regionId}, ${fx.user.userId}, 9)`
    const blocks = await sql<{ id: number; uuid: string }[]>`
      select id, uuid from public.blocks where area_fk = ${at.north} and deleted_at is null order by "order", id`
    const [, second, third] = blocks.map((row) => row.id)
    const was = orderFingerprint(blocks.map((row) => row.uuid))
    await bothMove('blocks.reorder', blockReorderQueue, { areaId: at.north, orderedIds: [third, second], was })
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
    const stored = await sql<
      { id: number }[]
    >`select id from public.topos where block_fk = ${at.staying} order by "order", id`
    const was = orderFingerprint(stored.map((row) => row.id))
    await bothMove('topos.reorder', topoReorderQueue, { blockId: at.staying, orderedIds: [topo.id], was })
  })

  it('moves two sectors at once, every route beneath either rechained', async () => {
    const was = await parents('areas', 'parent_fk', [at.north, at.south])
    await bothMove('areas.move', areaMoveQueue, { areaIds: [at.north, at.south], parentId: at.a, was })
  })

  it('moves the lined route on again without an Undo, leaving the lines its first move took', async () => {
    await bothMove('routes.move', routeMoveQueue, {
      blockId: at.staying,
      routeIds: [at.line],
      topoLines: await linesLost([at.line], at.staying),
      was: (await parents('routes', 'block_fk', [at.line])) as Record<string, number>,
    })
  })
})
