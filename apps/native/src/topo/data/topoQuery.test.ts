import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { blockToposOf, blockToposQuery, foundOf, type BlockToposRow } from './topoQuery'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  // Stored out of order; the third topo has a file without a photo, the fourth no file at all.
  const rows = [
    `insert into blocks (id, nid, name, "order", region_fk) values
      (uuid(), 1, 'Roof', 0, 1), (uuid(), 2, 'Slab', 1, 1), (uuid(), 3, '', 2, 1)`,
    `insert into files (id, path, width, height, region_fk) values
      ('f1', '/a.jpg', 4000, 3000, 1), ('f2', '/b.jpg', null, null, 1), ('f3', null, null, null, 1)`,
    `insert into topos (id, nid, block_fk, file_fk, "order", region_fk) values
      (uuid(), 10, 1, 'f1', 1, 1), (uuid(), 11, 1, 'f2', 0, 1), (uuid(), 12, 1, 'f3', 2, 1), (uuid(), 13, 1, 'gone', 3, 1)`,
    `insert into routes (id, nid, name, block_fk, user_grade_fk, deleted_at, region_fk) values
      (uuid(), 1, 'Arc', 1, 7, null, 1), (uuid(), 2, 'Gone', 1, 3, '2026-01-01', 1), (uuid(), 3, 'Other', 2, null, null, 1)`,
    `insert into topo_routes (id, nid, topo_fk, route_fk, path, top_type, region_fk) values
      (uuid(), 100, 10, 1, 'M0.2,0.8 L0.3,0.2 Z', 'topout', 1),
      (uuid(), 101, 10, 2, 'M0.5,0.8 L0.5,0.2 Z', 'top', 1),
      (uuid(), 102, 10, 3, 'M0.6,0.8 L0.6,0.2 Z', 'top', 1),
      (uuid(), 103, 11, 1, '  ', 'top', 1),
      (uuid(), 104, 11, 1, 'Q1,2', 'top', 1)`,
  ]
  for (const sql of rows) await db.execute(sql)
})

afterEach(() => remove())

async function topos(blockId: number) {
  const { parameters, sql } = blockToposQuery(blockId, 'Block')
  return blockToposOf(await db.getOptional<BlockToposRow>(sql, parameters))
}

test('the topos that have a photo, in their order', async () => {
  const found = await topos(1)
  expect(found?.block).toBe('Roof')
  expect(found?.topos.map(({ height, id, path, width }) => ({ height, id, path, width }))).toEqual([
    { height: undefined, id: 11, path: '/b.jpg', width: undefined },
    { height: 3000, id: 10, path: '/a.jpg', width: 4000 },
  ])
})

test('a line with its route, and none of a deleted route or of another block', async () => {
  const lines = (await topos(1))?.topos[1].lines
  expect(lines).toMatchObject([{ gradeFk: 7, id: 100, name: 'Arc', routeId: 1, topType: 'topout' }])
  expect(lines?.[0].points.map(({ type }) => type)).toEqual(['start', 'top'])
})

test('an empty path and one that cannot be read are no lines', async () => {
  expect((await topos(1))?.topos[0].lines).toEqual([])
})

test('a block without topos, and one that is gone', async () => {
  expect(await topos(2)).toEqual({ block: 'Slab', topos: [] })
  expect(await topos(9)).toBeUndefined()
})

test('a block or a topo that is missing is waited for until the device has settled', () => {
  const row = { block: 'Roof', topos: '[{"id":10,"path":"/a.jpg","width":null,"height":null,"lines":[]}]' }
  expect(foundOf(undefined, 10, false)).toBeUndefined()
  expect(foundOf(undefined, 10, true)).toBeNull()
  // Topos sync after their block.
  expect(foundOf({ block: 'Roof', topos: '[]' }, 10, false)).toBeUndefined()
  expect(foundOf({ block: 'Roof', topos: '[]' }, 10, true)).toEqual({ block: 'Roof', topos: [] })
  expect(foundOf(row, 10, false)?.topos).toHaveLength(1)
  expect(foundOf(row, 11, false)).toBeUndefined()
})

test('a block without a name is called by its place, as on the map', async () => {
  expect((await topos(3))?.block).toBe('Block 3')
})
