import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { inLevel, matching, REGION_PLACES_SQL, regionPlaces, type RegionPlaceRow } from './places'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into areas (id, nid, name, parent_fk, region_fk, type) values
      ('a1', 1, 'Valley', null, 1, 'area'), ('a2', 2, 'Side valley', 1, 1, 'area'),
      ('a4', 4, 'Moss Wall', 2, 1, 'sector'), ('a5', 5, '', 1, 1, null),
      ('a6', 6, 'Wall 10', 1, 1, 'sector'), ('a7', 7, 'Wall 2', 1, 1, 'sector'),
      ('a8', 8, 'Round', 9, 1, 'area'), ('a9', 9, 'And round', 8, 1, 'area'),
      ('b1', 20, 'Elsewhere', null, 2, 'sector')`,
    `insert into blocks (id, nid, name, area_fk, region_fk, "order") values
      ('k4', 4, 'Slab', 4, 1, 1), ('k3', 3, '', 4, 1, 2), ('k9', 9, 'Alcove', 4, 1, 0),
      ('new', -5, 'Made offline', 4, 1, 3), ('k20', 20, 'Mossy', 20, 2, 0)`,
  ]))
})
afterEach(() => remove())

const read = async () => regionPlaces(await db.getAll<RegionPlaceRow>(REGION_PLACES_SQL, [1]))
const byUuid = async (uuid: string) => (await read()).find((place) => place.uuid === uuid)
const uuids = (places: { uuid: string }[]) => places.map(({ uuid }) => uuid)

it('reads only the places of its region', async () => {
  expect(uuids(await read()).sort()).toEqual(
    ['a1', 'a2', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'k3', 'k4', 'k9', 'new'].sort(),
  )
})

it('reads a block made offline', async () => {
  expect(await byUuid('new')).toMatchObject({ id: -5, kind: 'block', name: 'Made offline', parentId: 4 })
})

it('tells an area that holds nothing yet from one that holds areas', async () => {
  expect(await byUuid('a5')).toMatchObject({ kind: 'area', type: null })
  expect(await byUuid('a1')).toMatchObject({ kind: 'area', type: 'area' })
  expect(await byUuid('a4')).toMatchObject({ kind: 'sector', type: 'sector' })
})

it('names the areas above a place from the outermost down', async () => {
  expect((await byUuid('k4'))?.above).toEqual([
    { id: 1, kind: 'area', label: 'Valley' },
    { id: 2, kind: 'area', label: 'Side valley' },
    { id: 4, kind: 'sector', label: 'Moss Wall' },
  ])
  expect((await byUuid('a1'))?.above).toEqual([])
})

it('stops where two areas lie in each other', async () => {
  expect((await byUuid('a8'))?.above.map(({ label }) => label)).toEqual(['And round'])
})

it('shows a place without a name by its number or as unnamed', async () => {
  expect(await byUuid('k3')).toMatchObject({ name: 'Block 3', storedName: '' })
  expect(await byUuid('a5')).toMatchObject({ name: 'Unnamed', storedName: '' })
})

it('lists a level: its blocks in their order, its areas by name', async () => {
  const places = await read()
  expect(uuids(inLevel(places, 4, 'en'))).toEqual(['k9', 'k4', 'k3', 'new'])
  expect(uuids(inLevel(places, 1, 'en'))).toEqual(['a2', 'a5', 'a7', 'a6'])
  expect(uuids(inLevel(places, null, 'en'))).toEqual(['a1'])
})

it('finds places by the name they show', async () => {
  const places = await read()
  expect(uuids(matching(places, ' moss ', 'en'))).toEqual(['a4'])
  expect(uuids(matching(places, 'wall', 'en'))).toEqual(['a4', 'a7', 'a6'])
  expect(uuids(matching(places, 'block 3', 'en'))).toEqual(['k3'])
  expect(matching(places, '  ', 'en')).toEqual([])
})
