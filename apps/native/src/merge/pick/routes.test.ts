import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { REGION_PLACES_SQL, regionPlaces, type RegionPlaceRow } from '../../picker/region/places'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { REGION_ROUTES_SQL, regionRoutes, type RegionRouteRow } from './routes'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into areas (id, nid, name, region_fk, type) values ('a4', 4, 'Moss Wall', 1, 'sector')`,
    `insert into blocks (id, nid, name, area_fk, region_fk, "order") values ('k3', 3, '', 4, 1, 2)`,
    `insert into routes (id, nid, name, block_fk, region_fk) values
      ('r1', 1, 'Kante', 3, 1), ('new', -2, '', 3, 1), ('r3', 3, 'Elsewhere', 9, 2), ('r4', 4, 'Early', 8, 1)`,
  ]))
})
afterEach(() => remove())

it("reads the region's routes with their sector and where they lie, one made offline too", async () => {
  const places = regionPlaces(await db.getAll<RegionPlaceRow>(REGION_PLACES_SQL, [1]))
  const routes = regionRoutes(await db.getAll<RegionRouteRow>(REGION_ROUTES_SQL, [1]), places)
  const shown = routes.map(({ above, name, sectorId, uuid }) => [uuid, name, sectorId, above.map(({ label }) => label)])
  expect(shown.sort()).toEqual([
    ['new', 'Unnamed', 4, ['Moss Wall', 'Block 3']],
    ['r1', 'Kante', 4, ['Moss Wall', 'Block 3']],
    // Its block has not arrived.
    ['r4', 'Early', null, []],
  ])
})
