import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { REFERENCES_SQL, referencesOf, referencesParameters, type ReferenceRow } from './references'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
})
afterEach(() => remove())

const area = (nid: number, name: string, description: string, type = 'area') =>
  db.execute('insert into areas (id, nid, name, description, type) values (uuid(), ?, ?, ?, ?)', [
    nid,
    name,
    description,
    type,
  ])
const block = (nid: number, name: string, description: null | string = null, order = 0, areaFk = 0) =>
  db.execute('insert into blocks (id, nid, name, description, "order", area_fk) values (uuid(), ?, ?, ?, ?, ?)', [
    nid,
    name,
    description,
    order,
    areaFk,
  ])
const route = (nid: number, name: string, description: null | string, blockFk = 1) =>
  db.execute('insert into routes (id, nid, name, description, block_fk) values (uuid(), ?, ?, ?, ?)', [
    nid,
    name,
    description,
    blockFk,
  ])
const read = async (id = 42, type: 'areas' | 'routes' = 'routes') =>
  referencesOf(await db.getAll<ReferenceRow>(REFERENCES_SQL, referencesParameters({ id, type })), 'en')

it('lists areas, then blocks, then routes, each by name', async () => {
  await route(7, 'Zorn', 'Left of !routes:42!.')
  await route(6, 'Route 10', '!routes:42!')
  await route(5, 'Route 2', '!routes:42!')
  await block(1, 'Moss Wall', 'Home of !routes:42! and !routes:7!.', 0, 3)
  await area(3, 'South', 'See !routes:42!', 'sector')
  await area(2, 'Forest', 'See !routes:42!')
  expect(await read()).toEqual([
    { id: 2, kind: 'area', name: 'Forest', within: undefined },
    { id: 3, kind: 'sector', name: 'South', within: undefined },
    { id: 1, kind: 'block', name: 'Moss Wall', within: 'South' },
    { id: 5, kind: 'route', name: 'Route 2', within: 'Moss Wall' },
    { id: 6, kind: 'route', name: 'Route 10', within: 'Moss Wall' },
    { id: 7, kind: 'route', name: 'Zorn', within: 'Moss Wall' },
  ])
})

it('takes the whole number, the kind and any letter case', async () => {
  await block(1, 'Longer', '!routes:421!')
  await block(2, 'Shorter', '!routes:4!')
  await block(3, 'Other kind', '!blocks:42!')
  await block(4, 'Prose', 'routes:42')
  await block(5, 'Capital', '!Routes:42!')
  expect((await read()).map(({ name }) => name)).toEqual(['Capital'])
})

it('leaves out what is deleted, and the route itself', async () => {
  await block(1, 'Gone', '!routes:42!')
  await area(1, 'Gone too', '!routes:42!')
  await route(41, 'Gone as well', '!routes:42!')
  for (const table of ['areas', 'blocks', 'routes']) await db.execute(`update ${table} set deleted_at = '2026-01-01'`)
  await route(42, 'Itself', 'Sit start of !routes:42!')
  expect(await read()).toEqual([])
})

it('numbers a block without a name, and says so of a route', async () => {
  await block(1, '', '!routes:42!', 2)
  await route(5, '', '!routes:42!')
  await route(6, 'Its block has not arrived', '!routes:42!', 9)
  expect(await read()).toEqual([
    { id: 1, kind: 'block', name: 'Block 3', within: undefined },
    { id: 6, kind: 'route', name: 'Its block has not arrived', within: undefined },
    { id: 5, kind: 'route', name: 'Unnamed', within: 'Block 3' },
  ])
})

it("has the topo of a block and of a route, with that route's line alone", async () => {
  await area(2, 'Forest', '!routes:42!')
  await block(1, 'Roof', '!routes:42!')
  await route(5, 'Arc', '!routes:42!')
  await route(6, 'Not drawn', '!routes:42!')
  await route(7, 'Neighbour', null)
  await db.execute(
    `insert into files (id, path, width, height) values ('a', '/a.jpg', 40, 30), ('b', '/b.jpg', 40, 30)`,
  )
  await db.execute(
    `insert into topos (id, nid, block_fk, file_fk, "order") values (uuid(), 10, 1, 'b', 1), (uuid(), 11, 1, 'a', 0)`,
  )
  await db.execute(
    `insert into topo_routes (id, nid, topo_fk, route_fk, path, top_type) values
      (uuid(), 100, 10, 5, 'M0.1,0.9 L0.1,0.2 Z', 'top'), (uuid(), 101, 10, 7, 'M0.5,0.9 L0.5,0.5 L0.5,0.2 Z', 'top')`,
  )
  expect((await read()).map(({ name, topo }) => [name, topo?.view.path, topo?.line?.id])).toEqual([
    ['Forest', undefined, undefined],
    ['Roof', '/a.jpg', undefined],
    ['Arc', '/b.jpg', 100],
    ['Not drawn', undefined, undefined],
  ])
  // On the raw row: what picks the topo would hide a line too many.
  const rows = await db.getAll<ReferenceRow>(REFERENCES_SQL, referencesParameters({ id: 42, type: 'routes' }))
  expect(rows.find(({ name }) => name === 'Arc')?.topos).not.toContain('Neighbour')
})

it('finds what mentions an area, the route with the same number included', async () => {
  await area(2, 'Forest', 'Above !areas:7!.')
  await area(7, 'North', 'The sector itself.', 'sector')
  await block(1, 'Moss Wall', 'In !areas:7!', 0, 7)
  await block(2, 'Elsewhere', 'In !areas:71!')
  await route(7, 'Arc', 'The best of !areas:7!')
  await route(8, 'Other kind', '!routes:7!')
  expect((await read(7, 'areas')).map(({ kind, name }) => [kind, name])).toEqual([
    ['area', 'Forest'],
    ['block', 'Moss Wall'],
    ['route', 'Arc'],
  ])
})
