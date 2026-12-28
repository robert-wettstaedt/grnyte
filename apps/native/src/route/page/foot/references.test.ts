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
const read = async (id = 42) =>
  referencesOf(await db.getAll<ReferenceRow>(REFERENCES_SQL, referencesParameters(id)), 'en')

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
