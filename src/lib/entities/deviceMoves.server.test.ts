/**
 * Each move's optimistic write against its server handler: one fixture on the throwaway DB, the maintainer's device
 * loaded from it, the move applied on both, then every synced column of the guidebook compared.
 */
import { reachable, sql } from '$lib/db/testDb'
import { areaMoveQueue } from '$lib/entities/area/queue'
import { blockMoveQueue } from '$lib/entities/block/queue'
import { moveNames } from '$lib/entities/deviceMoves'
import { routeMoveQueue } from '$lib/entities/route/queue'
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
  for (const table of ['areas', 'blocks', 'routes', 'topo_routes']) {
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

    expect(names).toEqual({
      ids: [await uuid('blocks', at.staying), await uuid('blocks', at.block)],
      to: await uuid('areas', at.south),
      was: {
        [await uuid('blocks', at.block)]: await uuid('areas', at.south),
        [await uuid('blocks', at.staying)]: await uuid('areas', at.north),
      },
    })
  })
})
