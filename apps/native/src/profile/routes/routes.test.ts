import { ROUTES_BY_ID_SQL } from '@grnyte/shared/powersync/sql'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { m } from '../../paraglide/messages'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { ROUTE_ROWS_SQL, routeRowsOf, type RouteRecord } from './routes'

const SHORT = 'M0.1,0.9 L0.1,0.2 Z'
const LONG = 'M0.1,0.9 L0.2,0.5 L0.1,0.2 Z'
const SEED = [
  `insert into areas (id, nid, name) values ('a1', 1, 'North')`,
  `insert into blocks (id, nid, name, "order", area_fk) values ('b1', 1, 'Prow', 0, 1), ('b2', 2, '', 2, 99)`,
  `insert into routes (id, nid, name, block_fk, grade_fk, rating, user_grade_fk, user_rating) values
    ('r5', 5, 'Karma', 1, 3, 1, 12, 3), ('r6', 6, null, 2, 3, 1, null, null), ('r7', 7, 'Alone', 99, null, null, 4, null),
    ('r8', 8, 'Beside', 1, null, null, 4, 1)`,
  `insert into files (id, path, width, height) values ('a', '/a.jpg', 4000, 3000), ('c', '/c.jpg', 30, 40)`,
  `insert into topos (id, nid, block_fk, file_fk, "order") values ('t1', 1, 1, 'a', 0), ('t2', 2, 1, 'c', 1)`,
  `insert into topo_routes (id, nid, topo_fk, route_fk, path, top_type) values
    ('l1', 1, 1, 5, '${SHORT}', 'top'), ('l2', 2, 2, 5, '${LONG}', 'topout')`,
]

let db: PowerSyncDatabase
let remove: () => Promise<void>
beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase(SEED))
})
afterEach(() => remove())

const records = (ids: number[], arrived = true) =>
  db.getAll<RouteRecord>(ROUTE_ROWS_SQL, [JSON.stringify(ids), arrived ? 1 : 0])
// Turned around, as the database promises no order.
const read = async (ids: number[], arrived?: boolean) => routeRowsOf(ids, (await records(ids, arrived)).reverse())

describe('routes by their ids', () => {
  it('have their place, and the grade and stars of the community', async () => {
    expect(await read([5])).toMatchObject([{ gradeFk: 12, id: 5, name: 'Karma', places: ['North', 'Prow'], rating: 3 }])
  })

  it('are named without a name, with only the places that are on the device', async () => {
    expect(await read([6, 7])).toEqual([
      {
        gradeFk: undefined,
        id: 6,
        name: m.common_unnamed(),
        places: [`${m.common_block()} 3`],
        rating: undefined,
        topo: null,
      },
      { gradeFk: 4, id: 7, name: 'Alone', places: [], rating: undefined, topo: null },
    ])
  })

  it('come in the order of the ids, without one that is gone', async () => {
    expect((await read([7, 99, 5, 6])).map(({ id }) => id)).toEqual([7, 5, 6])
    await db.execute('delete from routes where nid = 5')
    expect((await read([7, 99, 5, 6])).map(({ id }) => id)).toEqual([7, 6])
  })

  it('leave out what is only in the list before, whose records a watch still holds', async () => {
    expect(routeRowsOf([6, 8], await records([5, 6])).map(({ id }) => id)).toEqual([6])
  })

  it('are the ones the web app reads', async () => {
    const ids = [8, 5, 99, 7]
    const web = await db.getAll<{ nid: number }>(ROUTES_BY_ID_SQL, [JSON.stringify(ids)])
    expect((await read(ids)).map(({ id }) => id).sort()).toEqual(web.map(({ nid }) => nid))
  })
})

describe('the photo of a route', () => {
  it('is the one with its longest line, and that line', async () => {
    const [karma] = await read([5])
    expect(karma.topo).toMatchObject({
      line: { id: 2, routeId: 5, topType: 'topout' },
      view: { height: 40, path: '/c.jpg', width: 30 },
    })
  })

  it('is none for a route that is drawn nowhere, though its block has photos', async () => {
    expect((await read([8]))[0].topo).toBeNull()
  })

  it('may still come before the guidebook has arrived, while one that is there shows', async () => {
    const rows = await read([5, 8], false)
    expect(rows[0].topo?.view.path).toBe('/c.jpg')
    expect(rows[1].topo).toBeUndefined()
  })
})
