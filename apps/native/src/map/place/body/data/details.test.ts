import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { deviceDatabase } from '../../../../sync/deviceDatabase.harness'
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
  })
  expect((await details('area-3'))?.located).toBe(false)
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
