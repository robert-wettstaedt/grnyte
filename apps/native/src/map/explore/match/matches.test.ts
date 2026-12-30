import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { filterParameters } from '@grnyte/shared/map/explore/parameters'
import { totalsOf } from '@grnyte/shared/map/explore/summary'
import { ROUTE_MAP_SQL } from '@grnyte/shared/powersync/sql'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { OWN_ASCENTS_SQL } from '../../../ascents/own/ownTypes'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { FAVOURITES_SQL, matchesOf, readsOf, SENT_ROUTES_SQL, streamsOf, type Rows } from './matches'

let db: PowerSyncDatabase
let remove: () => Promise<void>

const ACCOUNT = 'reader'
const NOTHING: ParsedRouteFilter = { ascentStatus: undefined, favoritesOnly: false, filter: {} }
const BLOCKS = [
  { gradeCounts: new Map([[5, 2]]), id: 1, routeCount: 3 },
  { gradeCounts: new Map([[9, 1]]), id: 2, routeCount: 1 },
]

/** What the hook does: only the reads asked for, then the rules. */
async function matches(parsed: ParsedRouteFilter, search = '') {
  const reads = readsOf(parsed, search)
  const read = <T>(wanted: boolean, sql: string, parameters: unknown[]) =>
    wanted ? db.getAll<T>(sql, parameters) : Promise.resolve([])
  const rows: Rows = {
    ascents: await read(reads.ascents, OWN_ASCENTS_SQL, [ACCOUNT]),
    favourites: await read(reads.favourites, FAVOURITES_SQL, [ACCOUNT]),
    routes: await read(reads.routes, ROUTE_MAP_SQL, filterParameters(parsed.filter)),
    sent: await read(reads.sent, SENT_ROUTES_SQL, [ACCOUNT]),
  }
  const { counts, routeBlocks } = matchesOf(parsed, search, BLOCKS, rows)
  return {
    blocks: Object.fromEntries(counts.routeCountByBlock),
    found: [...routeBlocks],
    total: totalsOf(counts).total,
  }
}

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('u1', 1, 'reader'), ('u2', 2, 'other')`)
  await db.execute(`insert into routes (id, nid, block_fk, name, description, user_grade_fk, user_rating) values
    ('r1', 1, 1, 'Slab', '', 5, 3), ('r2', 2, 1, 'Crack', 'A slab start', 5, 1), ('r3', 3, 1, 'Project', '', null, null),
    ('r4', 4, 2, 'Roof', '', 9, 3)`)
  await db.execute(`insert into ascents (id, nid, created_by, route_fk, type) values
    ('a1', 1, 1, 1, 'flash'), ('a2', 2, 1, 2, 'attempt'), ('a3', 3, 2, 4, 'redpoint')`)
  await db.execute(`insert into favorites (id, nid, auth_user_fk, route_fk, block_fk) values
    ('f1', 1, 'reader', 4, null), ('f2', 2, 'other', 1, null), ('f3', 3, 'reader', null, 1)`)
})

afterEach(() => remove())

describe('matchesOf', () => {
  it('takes the blocks summaries without a filter and reads no routes', async () => {
    expect(await matches(NOTHING)).toEqual({ blocks: { 1: 3, 2: 1 }, found: [], total: 4 })
    expect(readsOf(NOTHING, 'a')).toEqual({ ascents: false, favourites: false, routes: false, sent: false })
  })

  it('counts the routes a rating keeps', async () => {
    expect(await matches({ ...NOTHING, filter: { minRating: 3 } })).toEqual({
      blocks: { 1: 1, 2: 1 },
      found: [],
      total: 2,
    })
  })

  it("takes only the reader's own sends from what is still to do", async () => {
    expect((await matches({ ...NOTHING, ascentStatus: 'todo' })).blocks).toEqual({ 1: 2, 2: 1 })
  })

  it('knows a sent route from one only tried', async () => {
    expect((await matches({ ...NOTHING, ascentStatus: 'done' })).blocks).toEqual({ 1: 1 })
    expect((await matches({ ...NOTHING, ascentStatus: 'project' })).blocks).toEqual({ 1: 1 })
  })

  it("keeps only the reader's favourite routes, not favourite blocks", async () => {
    expect((await matches({ ...NOTHING, favoritesOnly: true })).blocks).toEqual({ 2: 1 })
  })

  it('finds routes by name and description, within the filter', async () => {
    expect((await matches(NOTHING, 'slab')).found).toEqual([1])
    expect((await matches({ ...NOTHING, filter: { minRating: 3 } }, 'crack')).found).toEqual([])
    expect((await matches({ ...NOTHING, ascentStatus: 'done' }, 'crack')).found).toEqual([])
    expect((await matches(NOTHING, 's')).found).toEqual([])
  })
})

describe('streamsOf', () => {
  it('waits for the blocks and the routes, and for the ascents only where they decide', () => {
    expect(streamsOf(NOTHING, '')).toEqual(['map'])
    expect(streamsOf(NOTHING, 'slab')).toEqual(['map', 'guidebook'])
    expect(streamsOf({ ...NOTHING, ascentStatus: 'todo' }, '')).toEqual(['map', 'guidebook', 'region_activity'])
    expect(streamsOf({ ...NOTHING, filter: { hasBeta: true } }, '')).toEqual(['map', 'guidebook', 'region_activity'])
  })
})
