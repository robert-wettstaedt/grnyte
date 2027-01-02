import { filterParameters } from '@grnyte/shared/map/explore/parameters'
import { ROUTE_LIST_SQL } from '@grnyte/shared/powersync/sql'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { FIRST_ASCENTS_SQL, type FirstAscent } from './firstAscents'

const SEED = [
  `insert into users (id, nid, auth_user_fk) values ('u1', 1, 'me'), ('u2', 2, 'other')`,
  `insert into first_ascensionists (id, nid, name, region_fk, user_fk) values
    ('1', 1, 'Me here', 1, 1), ('2', 2, 'Me there', 2, 1), ('3', 3, 'Other', 1, 2), ('4', 4, 'Nobody', 1, null)`,
  `insert into routes (id, nid, first_ascent_year) values
    ('r1', 1, 1999), ('r2', 2, null), ('r3', 3, 2020), ('r4', 4, 2020), ('r5', 5, 2024), ('r6', 6, 2025)`,
  // 4 before 3, so the order is not the one of the links. Route 9 is gone.
  `insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk) values
    ('1', 1, 2, 1), ('2', 2, 4, 2), ('3', 3, 3, 1), ('4', 4, 1, 1), ('5', 5, 1, 2), ('6', 6, 5, 3), ('7', 7, 6, 4),
    ('8', 8, 9, 1)`,
]

let db: PowerSyncDatabase
let remove: () => Promise<void>
beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase(SEED))
})
afterEach(() => remove())

const read = (account = 'me') => db.getAll<FirstAscent>(FIRST_ASCENTS_SQL, [account])

describe('the first ascents of a person', () => {
  it('are those of every name linked to them, each once, the latest year first and without a year last', async () => {
    expect(await read()).toEqual([
      { id: 3, year: 2020 },
      { id: 4, year: 2020 },
      { id: 1, year: 1999 },
      { id: 2, year: null },
    ])
  })

  it('are none for an account that no name is linked to', async () => {
    expect(await read('stranger')).toEqual([])
  })

  it('are the routes the web app lists', async () => {
    const web = await db.getAll<{ nid: number }>(ROUTE_LIST_SQL, filterParameters({ firstAscensionists: [1, 2] }, {}))
    expect((await read()).map(({ id }) => id).sort()).toEqual(web.map(({ nid }) => nid).sort())
  })
})
