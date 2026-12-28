import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { ROUTE_PAGE_SQL, siblingsOf, toRoutePage, type RoutePageRow } from './routePage'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  const rows = [
    `insert into regions (id, nid, name) values (uuid(), 1, 'Nordwald')`,
    `insert into blocks (id, nid, name, "order", geolocation_fk, region_fk) values
      (uuid(), 1, 'Roof', 0, 5, 1), (uuid(), 2, '', 1, null, 1)`,
    `insert into geolocations (id, nid, lat, long, region_fk) values (uuid(), 5, 50.1, 11.2, 1)`,
    `insert into routes (id, nid, name, block_fk, grade_fk, user_grade_fk, rating, user_rating, description, created_by,
        first_ascent_year, region_fk) values
      (uuid(), 1, 'Arc', 1, 6, 7, 1, 2, ' Start low. ', 4, 2019, 1), (uuid(), 2, '', 2, null, null, null, null, null, null, null, 1)`,
    `insert into routes (id, nid, name, block_fk, deleted_at, region_fk) values
      (uuid(), 3, 'Left', 1, null, 1), (uuid(), 4, 'Gone', 1, '2026-01-01', 1)`,
    `insert into routes_to_tags (id, route_fk, tag_fk, region_fk) values ('1-roof', 1, 'roof', 1), ('1-highball', 1, 'highball', 1)`,
    `insert into first_ascensionists (id, nid, name, user_fk, region_fk) values (uuid(), 1, 'Mira', 4, 1), (uuid(), 2, 'Jo', null, 1)`,
    `insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk, region_fk) values
      (uuid(), 1, 1, 1, 1), (uuid(), 2, 1, 2, 1), (uuid(), 3, 1, 9, 1)`,
  ]
  for (const sql of rows) await db.execute(sql)
})

afterEach(() => remove())

const read = async (id: number) => toRoutePage(await db.getOptional<RoutePageRow>(ROUTE_PAGE_SQL, [`[${id}]`]), 'Block')

test('a route with what its page shows', async () => {
  expect(await read(1)).toEqual({
    block: { id: 1, name: 'Roof' },
    createdBy: 4,
    description: 'Start low.',
    // The third one has not arrived.
    firstAscents: [
      { name: 'Mira', userId: 4 },
      { name: 'Jo', userId: undefined },
    ],
    firstAscentYear: 2019,
    // The grade its climbers give it, not the one it was created with.
    gradeFk: 7,
    id: 1,
    name: 'Arc',
    originalGradeFk: 6,
    pending: false,
    rating: 2,
    region: undefined,
    regionFk: 1,
    siblings: [
      { id: 1, name: 'Arc' },
      { id: 3, name: 'Left' },
    ],
    spot: { lat: 50.1, long: 11.2 },
    tags: ['highball', 'roof'],
  })
})

test('a route that says nothing, on a block without a name', async () => {
  expect(await read(2)).toMatchObject({
    block: { id: 2, name: 'Block 2' },
    createdBy: undefined,
    description: '',
    firstAscents: [],
    firstAscentYear: undefined,
    gradeFk: undefined,
    name: '',
    originalGradeFk: undefined,
    rating: 0,
    spot: undefined,
    tags: [],
  })
})

test('the region has a name only for a reader of several', async () => {
  await db.execute(`insert into regions (id, nid, name) values (uuid(), 2, 'Südwald')`)
  expect((await read(1))?.region).toBe('Nordwald')
})

test('a route that is not on the device', async () => {
  expect(await read(9)).toBeUndefined()
})

test('the block has not arrived yet', async () => {
  await db.execute('delete from blocks')
  expect((await read(1))?.block).toEqual({ id: 1, name: undefined })
})

test('the block has its first topo with a photo', async () => {
  expect((await read(1))?.block.topo).toBeUndefined()
  await db.execute(
    `insert into files (id, path, width, height, region_fk) values ('a', '/a.jpg', 40, 30, 1), ('b', '/b.jpg', 40, 30, 1)`,
  )
  await db.execute(
    `insert into topos (id, nid, block_fk, file_fk, "order", region_fk) values
      (uuid(), 10, 1, 'b', 1, 1), (uuid(), 11, 1, 'a', 0, 1), (uuid(), 12, 2, 'b', 0, 1)`,
  )
  expect((await read(1))?.block.topo).toEqual({ view: { height: 30, path: '/a.jpg', width: 40 } })
})

const start = (x: number) => ({ id: `${x}`, type: 'start' as const, x, y: 0 })

test('the siblings stand as the topos draw them, from left to right', async () => {
  const topos = [
    {
      lines: [
        { points: [start(0.6)], routeId: 1 },
        { points: [start(0.2)], routeId: 3 },
      ],
    },
  ]
  expect(siblingsOf(await read(1), topos)).toMatchObject({
    next: { href: '3', label: 'Left' },
    position: 2,
    prev: { label: 'Left' },
    total: 2,
  })
})

test('no siblings before the topos are read: their order is not known yet', async () => {
  expect(siblingsOf(await read(1), undefined)).toBeNull()
})

test('a route alone on its block has no siblings', async () => {
  expect(siblingsOf(await read(2), [])).toBeNull()
  expect(siblingsOf(undefined, [])).toBeNull()
})
