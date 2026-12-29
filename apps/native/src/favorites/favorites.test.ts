import type { FavoriteEntityType } from '@grnyte/shared/entities/logbook/favorite/schema'
import { json } from '@grnyte/shared/powersync/rows'
import { AREA_MAP_SQL, MAP_SQL } from '@grnyte/shared/powersync/sql'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { saveFavorite } from '../handoff/save'
import { m } from '../paraglide/messages'
import { deviceDatabase } from '../sync/deviceDatabase.harness'
import { FAVORITES_SQL, favoritesOf, type FavoriteRecord } from './favorites'

const favorite = (nid: number, time: string, type: FavoriteEntityType, object: number, account = 'me') =>
  `insert into favorites (id, nid, auth_user_fk, user_fk, created_at, ${type}_fk) values
    ('${nid}', ${nid}, '${account}', ${account === 'me' ? 1 : 2}, '2026-01-${time}:00:00.000000Z', ${object})`

const SEED = [
  `insert into users (id, nid, auth_user_fk) values ('u1', 1, 'me'), ('u2', 2, 'other')`,
  `insert into areas (id, nid, name, type, parent_fk) values
    ('a1', 1, 'Valley', 'area', null), ('a2', 2, 'North', 'area', 1), ('a3', 3, 'Slabs', 'sector', 2), ('a4', 4, '', 'sector', 3)`,
  `insert into blocks (id, nid, name, "order", area_fk) values
    ('b1', 1, 'Prow', 0, 3), ('b2', 2, '', 2, 1), ('b3', 3, 'Alone', 0, 99), ('b4', 4, 'Theirs', 0, 1), ('b5', 5, 'Next', 0, 1)`,
  `insert into routes (id, nid, name, block_fk) values ('r1', 1, 'Karma', 1), ('r2', 2, 'Other', 1)`,
  `insert into files (id, path, width, height) values ('late', '/late.jpg', 1, 2), ('first', '/first.jpg', 30, 40)`,
  `insert into topos (id, nid, block_fk, file_fk, "order") values ('t1', 1, 1, 'late', 1), ('t2', 2, 1, 'first', 0)`,
  // Not in the order of their time. The numbers repeat across the types. Area 98, block 98 and route 98 are gone.
  favorite(1, '02T10', 'block', 1),
  favorite(2, '04T10', 'block', 2),
  favorite(3, '03T10', 'block', 3),
  favorite(4, '05T10', 'block', 4, 'other'),
  favorite(5, '01T10', 'route', 1),
  favorite(6, '06T10', 'route', 2),
  favorite(7, '01T10', 'area', 1),
  favorite(8, '01T10', 'area', 4),
  favorite(9, '01T09', 'area', 3),
  favorite(10, '01T08', 'area', 98),
  favorite(11, '01T07', 'block', 98),
  favorite(12, '01T06', 'route', 98),
]

let db: PowerSyncDatabase
let remove: () => Promise<void>
beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase(SEED))
})
afterEach(() => remove())

const read = async (arrived = true) =>
  favoritesOf(await db.getAll<FavoriteRecord>(FAVORITES_SQL, ['me', arrived ? 1 : 0]))
const ids = (rows: readonly { id: number }[]) => rows.map(({ id }) => id)

describe('the favorites of a person', () => {
  it('are three lists, each the newest first, without those of others and those whose object is gone', async () => {
    const { areas, blocks, routes } = await read()
    expect(routes).toEqual([2, 1])
    expect(ids(blocks)).toEqual([2, 3, 1])
    // Two of one moment: the later number first.
    expect(ids(areas)).toEqual([4, 1, 3])
  })

  it('are all named for removal, also those whose object is gone', async () => {
    const { all } = await read()
    expect(all).toHaveLength(11)
    expect(all.slice(0, 2)).toEqual([
      { entityId: 2, entityType: 'route' },
      { entityId: 2, entityType: 'block' },
    ])
    expect(all.slice(-3)).toEqual([
      { entityId: 98, entityType: 'area' },
      { entityId: 98, entityType: 'block' },
      { entityId: 98, entityType: 'route' },
    ])
  })

  it('leave a list when their object is deleted, and stay among all', async () => {
    await db.execute('delete from blocks where nid = 2')
    const { all, blocks } = await read()
    expect(ids(blocks)).toEqual([3, 1])
    expect(all).toHaveLength(11)
  })

  it('show a change made offline at once', async () => {
    await saveFavorite(db, 'me', { entityId: 5, entityType: 'block', saved: true })
    await saveFavorite(db, 'me', { entityId: 2, entityType: 'block', saved: false })
    const { all, blocks } = await read()
    expect(ids(blocks)).toEqual([5, 3, 1])
    expect(all).toHaveLength(11)
  })
})

describe('where a favorite lies', () => {
  it('is up to two areas, the outer one first', async () => {
    const { areas, blocks } = await read()
    expect(blocks.map(({ name, places }) => [name, places])).toEqual([
      [`${m.common_block()} 3`, ['Valley']],
      ['Alone', []],
      ['Prow', ['North', 'Slabs']],
    ])
    expect(areas).toEqual([
      { id: 4, kind: 'sector', name: m.common_unnamed(), places: ['North', 'Slabs'] },
      { id: 1, kind: 'area', name: 'Valley', places: [] },
      { id: 3, kind: 'sector', name: 'Slabs', places: ['Valley', 'North'] },
    ])
  })

  it('has the names the web app shows', async () => {
    type Above = null | { name: string; parent?: Above }
    const names = (above: Above | undefined): string[] => (above ? [...names(above.parent), above.name] : [])
    const above = async (sql: string, column: string) =>
      new Map((await db.getAll<Record<string, unknown>>(sql)).map((row) => [row.nid, names(json<Above>(row[column]))]))
    const web = { areas: await above(AREA_MAP_SQL, 'parent'), blocks: await above(MAP_SQL, 'area') }
    const { areas, blocks } = await read()
    for (const { id, places } of blocks) expect(places).toEqual(web.blocks.get(id))
    for (const { id, places } of areas) expect(places).toEqual(web.areas.get(id))
  })
})

describe('the photo of a favorite block', () => {
  const photos = async (arrived: boolean) => (await read(arrived)).blocks.map(({ topo }) => topo)

  it('is its first one, or none', async () => {
    expect(await photos(true)).toEqual([null, null, { view: { height: 40, path: '/first.jpg', width: 30 } }])
  })

  it('may still come before the guidebook has arrived, while one that is there shows', async () => {
    const [second, , first] = await photos(false)
    expect(second).toBeUndefined()
    expect(first?.view.path).toBe('/first.jpg')
  })
})
