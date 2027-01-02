import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { deviceDatabase } from '../../../../sync/deviceDatabase.harness'
import { idOf } from '../../../markers/places/places'
import { detailsOf, detailsQuery, type DetailsRow } from './details'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  const areas = [
    [1, 'Forest', null, 'area'],
    [2, 'North', 1, 'sector'],
    [3, 'Empty', 1, 'sector'],
  ]
  for (const row of areas) {
    await db.execute(
      'insert into areas (id, nid, name, parent_fk, type, region_fk, created_by) values (uuid(), ?, ?, ?, ?, 1, 4)',
      row,
    )
  }
  await db.execute(
    `insert into geolocations (id, nid, lat, long, area_fk, block_fk, region_fk) values
      (uuid(), 1, 50.5, 8.25, null, 2, 1), (uuid(), 2, 50.6, 8.5, 2, null, 1)`,
  )
  const blocks = [
    [1, '', 2, 1, null, '{}'],
    [2, 'Roof', 2, 0, 1, '{"5":2,"none":1}'],
  ]
  for (const row of blocks) {
    await db.execute(
      `insert into blocks (id, nid, name, area_fk, "order", geolocation_fk, grade_counts, region_fk, created_by)
       values (uuid(), ?, ?, ?, ?, ?, ?, 1, 5)`,
      row,
    )
  }
  await db.execute(
    `insert into routes (id, nid, name, block_fk, region_fk, user_grade_fk, user_rating) values
      (uuid(), 1, 'Zed', 2, 1, 21, 2), (uuid(), 2, 'Arc', 2, 1, null, null)`,
  )
})

afterEach(() => remove())

async function details(key: string) {
  const { parameters, sql } = detailsQuery(key)
  return detailsOf(key, await db.getOptional<DetailsRow>(sql, parameters), {
    block: 'Block',
    parking: 'Parking',
    unnamed: 'Unnamed',
  })
}

test('an area names its parent, what it holds and whether the map can show it', async () => {
  expect(await details('area-1')).toEqual({
    areas: [
      { key: 'area-3', kind: 'sector', name: 'Empty' },
      { key: 'area-2', kind: 'sector', name: 'North' },
    ],
    blocks: [],
    description: '',
    grades: new Map([[5, 2]]),
    kind: 'area',
    located: true,
    name: 'Forest',
    owner: { createdBy: 4, regionFk: 1 },
    parent: undefined,
    region: undefined,
    // Of all that lies below it.
    routeCount: 3,
    routes: [],
    spot: undefined,
    typed: true,
  })
  expect((await details('area-3'))?.located).toBe(false)
})

const addBlock = (nid: number, area: number, counts: string) =>
  db.execute(
    `insert into blocks (id, nid, name, area_fk, "order", grade_counts, region_fk) values (uuid(), ?, '', ?, 0, ?, 1)`,
    [nid, area, counts],
  )

test('an area has its description and the routes per grade of all that lies below it', async () => {
  await db.execute(`update areas set description = 'Sandstone.' where nid = 1`)
  await addBlock(3, 3, '{"5":1,"7":4}')
  expect(await details('area-1')).toMatchObject({
    description: 'Sandstone.',
    grades: new Map([
      [5, 3],
      [7, 4],
    ]),
    routeCount: 8,
  })
  expect(await details('area-2')).toMatchObject({ description: '', grades: new Map([[5, 2]]) })
})

test('routes without a grade count as routes only', async () => {
  await addBlock(3, 3, '{"none":5}')
  expect(await details('area-3')).toMatchObject({ grades: new Map(), routeCount: 5 })
})

test('an area without a type says so', async () => {
  await db.execute(
    `insert into areas (id, nid, name, parent_fk, type, region_fk, created_by) values (uuid(), 4, 'New', 1, null, 1, 4)`,
  )
  expect(await details('area-4')).toMatchObject({ kind: 'area', typed: false })
  expect(await details('area-2')).toMatchObject({ typed: true })
})

test('a sector holds its blocks in their order, one without a name by its place in it', async () => {
  const sector = await details('area-2')
  expect(sector).toMatchObject({
    kind: 'sector',
    parent: { key: 'area-1', kind: 'area', name: 'Forest' },
    routeCount: 3,
  })
  expect(sector?.blocks).toEqual([
    { key: 'block-2', kind: 'block', name: 'Roof' },
    { key: 'block-1', kind: 'block', name: 'Block 2' },
  ])
})

test('a block has its spot, its routes and what the menu asks', async () => {
  expect(await details('block-2')).toMatchObject({
    kind: 'block',
    located: true,
    owner: { createdBy: 5, regionFk: 1 },
    parent: { key: 'area-2', kind: 'sector', name: 'North' },
    routeCount: 3,
    routes: [
      { gradeFk: undefined, id: 2, kind: 'route', name: 'Arc', rating: 0 },
      { gradeFk: 21, id: 1, kind: 'route', name: 'Zed', rating: 2 },
    ],
    spot: { lat: 50.5, long: 8.25 },
  })
})

test('what has no name says so', async () => {
  await db.execute(`update areas set name = '' where nid = 2`)
  await db.execute(`update routes set name = '' where nid = 1`)
  expect(await details('area-2')).toMatchObject({ name: 'Unnamed' })
  expect((await details('area-1'))?.areas[0].name).toBe('Unnamed')
  expect(await details('block-2')).toMatchObject({
    parent: { name: 'Unnamed' },
    routes: [{ name: 'Unnamed' }, { name: 'Arc' }],
  })
})

test('a place names its region only to a reader of several', async () => {
  await db.execute(`insert into regions (id, nid, name) values (uuid(), 1, 'Nordwald')`)
  expect((await details('block-2'))?.region).toBeUndefined()
  await db.execute(`insert into regions (id, nid, name) values (uuid(), 2, 'Südwald')`)
  for (const key of ['area-2', 'block-2', 'parking-2']) expect((await details(key))?.region).toBe('Nordwald')
})

test('a block without a location cannot be shown on the map', async () => {
  expect(await details('block-1')).toMatchObject({ located: false, name: 'Block 2', spot: undefined })
})

test('parking belongs to its sector', async () => {
  expect(await details('parking-2')).toMatchObject({
    kind: 'parking',
    located: true,
    name: 'Parking',
    parent: { key: 'area-2', kind: 'sector', name: 'North' },
    spot: { lat: 50.6, long: 8.5 },
  })
})

test('a place that is gone, or never was one, is nothing', async () => {
  expect(await details('block-99')).toBeUndefined()
  expect(await details('route-1')).toBeUndefined()
  // A block's own spot is no parking.
  expect(await details('parking-1')).toBeUndefined()
})

/** Topos of the blocks 1 and 2, stored out of order. The first two of block 2 have no photo. */
async function addTopos() {
  await db.execute(
    `insert into files (id, path, width, height, region_fk) values
      ('a', '/a.jpg', 4000, 3000, 1), ('b', '/b.jpg', null, null, 1), ('c', '/c.jpg', 30, 40, 1), ('empty', null, null, null, 1)`,
  )
  await db.execute(
    `insert into topos (id, nid, block_fk, file_fk, "order", region_fk) values
      (uuid(), 10, 2, 'c', 3, 1), (uuid(), 11, 2, 'a', 2, 1), (uuid(), 12, 2, 'empty', 1, 1), (uuid(), 13, 2, null, 0, 1),
      (uuid(), 14, 1, 'b', 0, 1)`,
  )
}
const line = (id: number, topo: number, route: number, path: string) =>
  db.execute(
    `insert into topo_routes (id, nid, topo_fk, route_fk, path, top_type, region_fk) values (uuid(), ?, ?, ?, ?, 'topout', 1)`,
    [id, topo, route, path],
  )
const A = { height: 3000, path: '/a.jpg', width: 4000 }
const C = { height: 40, path: '/c.jpg', width: 30 }
const SHORT = 'M0.1,0.9 L0.1,0.2 Z'
const LONG = 'M0.1,0.9 L0.2,0.5 L0.1,0.2 Z'

test("a block's row has its first topo with a photo, an area's has none", async () => {
  await addTopos()
  expect((await details('area-2'))?.blocks).toEqual([
    { key: 'block-2', kind: 'block', name: 'Roof', topo: { view: A } },
    {
      key: 'block-1',
      kind: 'block',
      name: 'Block 2',
      topo: { view: { height: undefined, path: '/b.jpg', width: undefined } },
    },
  ])
  const forest = await details('area-1')
  expect(forest?.areas.filter((area) => area.topo != null)).toEqual([])
  expect((await details('block-2'))?.parent?.topo).toBeUndefined()
})

const topoOf = async (routeId: number) => (await details('block-2'))?.routes.find(({ id }) => id === routeId)?.topo

test("a route's row has the topo with its longest line, and that line", async () => {
  await addTopos()
  await line(100, 11, 1, SHORT)
  await line(101, 10, 1, LONG)
  // Longer still, but another route's.
  await line(102, 11, 2, `${LONG} M0.4,0.9`)
  const topo = await topoOf(1)
  expect(topo).toMatchObject({ line: { gradeFk: 21, id: 101, topType: 'topout' }, view: C })
  expect(topo?.line?.points.map(({ type, x, y }) => [type, x, y])).toEqual([
    ['start', 0.1, 0.9],
    ['middle', 0.2, 0.5],
    ['top', 0.1, 0.2],
  ])
})

test('of lines as long as each other the first topo counts', async () => {
  await addTopos()
  await line(100, 10, 1, SHORT)
  await line(101, 11, 1, SHORT)
  expect(await topoOf(1)).toMatchObject({ line: { id: 101 }, view: A })
})

test('a route without a line that can be read has no topo, though its block has', async () => {
  await addTopos()
  expect(await topoOf(1)).toBeUndefined()
  await line(100, 11, 1, 'Q1,2 L0.5,0.5 L0.6,0.6 L0.7,0.7')
  expect(await topoOf(1)).toBeUndefined()
  await line(101, 10, 1, SHORT)
  expect(await topoOf(1)).toMatchObject({ line: { id: 101 }, view: C })
})

test("a deleted route's line is left out", async () => {
  await addTopos()
  await line(100, 11, 1, SHORT)
  await db.execute(`update routes set deleted_at = '2026-01-01' where nid = 1`)
  expect(await topoOf(1)).toBeUndefined()
})

test('reads the negative number of a place made on this device', () => {
  expect(idOf('area--5')).toBe(-5)
  expect(detailsQuery('area--5')).toMatchObject({ parameters: [-5], sql: detailsQuery('area-5').sql })
})
