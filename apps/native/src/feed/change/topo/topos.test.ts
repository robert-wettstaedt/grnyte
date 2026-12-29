import { event } from '@grnyte/shared/entities/feed/event/event.harness'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import { stringifyTopoChange } from '@grnyte/shared/entities/guidebook/topo/change'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { changedIn } from '../changed'
import { topoIdsOf, TOPOS_SQL, toposById } from './topos'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into blocks (id, nid, name, region_fk) values (uuid(), 1, 'A', 1), (uuid(), 2, 'B', 1), (uuid(), 3, 'C', 1)`,
    `insert into files (id, path, width, height, region_fk) values
      ('f1', '/a.jpg', 4000, 3000, 1), ('f2', '/b.jpg', null, null, 1)`,
    `insert into topos (id, nid, block_fk, file_fk, "order", region_fk) values
      (uuid(), 10, 1, 'f1', 0, 1), (uuid(), 20, 2, 'f2', 0, 1)`,
    `insert into routes (id, nid, name, block_fk, user_grade_fk, region_fk) values (uuid(), 1, 'Arc', 1, 7, 1)`,
    `insert into topo_routes (id, nid, topo_fk, route_fk, path, top_type, region_fk) values
      (uuid(), 100, 10, 1, 'M0.2,0.8 L0.3,0.2 Z', 'topout', 1)`,
  ]))
})

afterEach(() => remove())

const read = async (...ids: number[]) => toposById(await db.getAll<{ topos: string }>(TOPOS_SQL, [JSON.stringify(ids)]))

test('the topos of several blocks by id, as a change draws them', async () => {
  const topos = await read(10, 20)
  expect(topos.get(10)).toMatchObject({
    imageHeight: 3000,
    imagePath: '/a.jpg',
    imageWidth: 4000,
    lines: [{ gradeFk: 7, id: 100, routeId: 1, topType: 'topout' }],
  })
  expect(topos.get(20)).toMatchObject({ imageHeight: undefined, imagePath: '/b.jpg', lines: [] })
})

test('a topo that moved to another block with its route, as when two blocks are merged', async () => {
  await db.execute('update topos set block_fk = 3 where nid = 10')
  await db.execute('update routes set block_fk = 3 where nid = 1')
  expect((await read(10)).get(10)).toMatchObject({ imagePath: '/a.jpg', lines: [{ id: 100 }] })
})

test('nothing for a topo of a deleted block: its topos stay on the device', async () => {
  await db.execute('delete from blocks where nid = 1')
  expect([...(await read(10, 20)).keys()]).toEqual([20])
})

test('nothing for a topo that is not there', async () => {
  expect((await read(99)).size).toBe(0)
})

test('the topos that changes name, each once: a new order names none', () => {
  const edit = (id: number, action: 'photoAdded' | 'photoReplaced' | 'reordered', topoId?: number) =>
    event({
      id,
      metadata: stringifyTopoChange({ action, topoId }),
      objectId: 1,
      objectType: 'block',
      parent: { id: 1, type: 'area' },
      verb: 'update',
    })
  const [group] = groupEvents([edit(1, 'photoAdded', 10), edit(2, 'photoReplaced', 10), edit(3, 'reordered')])
  expect(topoIdsOf(changedIn(group))).toEqual([10])
})
