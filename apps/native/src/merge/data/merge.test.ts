import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as server from '../../forms/row/serverCopy'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import * as sync from '../../sync/write/caughtUp'
import { readCounts, type Counted } from './preview'
import { saveMerge, type Choice } from './save'
import { READ_SIDE, readPair } from './side'

const KANTE = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d01'
const LINKE = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d02'
const B1 = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d11'
const B2 = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d12'
const S1 = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d21'
const S2 = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d22'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into areas (id, nid, name, description, region_fk, type, created_by) values
      ('${S1}', 1, 'Moss Wall', 'Shady', 1, 'sector', 5), ('${S2}', 2, 'Moss wall', null, 1, 'sector', 5)`,
    `insert into geolocations (id, nid, lat, long, estimated, block_fk, region_fk) values
      ('g1', 1, 50.5, 8.25, 1, 1, 1), ('g2', -2, 50.6, 8.35, 0, 2, 1)`,
    `insert into blocks (id, nid, name, area_fk, region_fk, "order", geolocation_fk) values
      ('${B1}', 1, null, 1, 1, 2, 1), ('${B2}', 2, 'Cube', 1, 1, 0, -2)`,
    `insert into routes (id, nid, name, description, grade_fk, user_grade_fk, rating, block_fk, region_fk) values
      ('${KANTE}', 1, 'Kante', 'Sit start', 11, 12, 0, 1, 1), ('${LINKE}', -2, 'Linke Kante', null, 10, null, 2, 2, 1)`,
    `insert into topos (id, nid, block_fk, file_fk, region_fk) values ('t1', 1, 1, 'f1', 1), ('t2', 2, 2, 'f2', 1)`,
    `insert into topo_routes (id, nid, topo_fk, route_fk, path, region_fk) values
      ('l1', 1, 1, 1, 'M0,0', 1), ('l2', 2, 2, 1, 'M1,1', 1)`,
    `insert into ascents (id, nid, route_fk, region_fk) values ('x1', 1, 1, 1), ('x2', 2, 1, 1), ('x3', 3, -2, 1)`,
  ]))
  // fallow-ignore-next-line code-duplication -- as the area's: offline, so a save does not wait for the server
  vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
})
afterEach(async () => {
  vi.restoreAllMocks()
  await remove()
})

const online = () => vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(undefined)
const ROUTES = { kind: 'routes' as const, sourceId: 1, survivorId: -2 }

it('reads the set grade, no stars as no rating, and where the route lies', async () => {
  expect(await READ_SIDE.routes(db, '1', false)).toEqual({
    createdBy: null,
    crumbs: ['Block 3'],
    fields: { description: 'Sit start', firstAscentYear: null, gradeFk: 11, name: 'Kante', rating: null },
    geolocation: undefined,
    id: 1,
    name: 'Kante',
    parentId: 1,
    regionFk: 1,
    uuid: KANTE,
  })
})

it('reads a block without a name as the value "none", shown by its number', async () => {
  expect(await READ_SIDE.blocks(db, B1, false)).toMatchObject({
    crumbs: ['Moss Wall'],
    fields: { description: null, geolocationFk: 1, name: null },
    geolocation: { estimated: true, id: 1, lat: 50.5, long: 8.25 },
    name: 'Block 3',
  })
})

it('reads a route made offline by its uuid', async () => {
  expect(await READ_SIDE.routes(db, LINKE, false)).toMatchObject({ id: -2, uuid: LINKE })
  expect(await READ_SIDE.routes(db, '99', false)).toBeNull()
})

it('waits once for a source that a refused merge took off the device', async () => {
  online()
  await db.execute('delete from routes where nid = 1')
  const back = vi.spyOn(sync, 'caughtUp').mockImplementation(async () => {
    await db.execute(`insert into routes (id, nid, name, block_fk, region_fk) values (?, 1, 'Kante', 1, 1)`, [KANTE])
  })
  const pair = await readPair(db, 'routes', { source: KANTE, survivor: LINKE })
  expect(back).toHaveBeenCalledOnce()
  expect(pair.source?.name).toBe('Kante')
})

it('waits for a survivor that still holds a refused value, and takes it as it stands after that', async () => {
  online()
  vi.spyOn(server, 'awaitsServer').mockImplementation(
    async (_db, _table, { nid }, connected) => connected && nid === -2,
  )
  const back = vi.spyOn(sync, 'caughtUp').mockImplementation(async () => {
    await db.execute(`update routes set name = 'From the server' where nid = -2`)
  })
  const pair = await readPair(db, 'routes', { source: KANTE, survivor: LINKE })
  expect(back).toHaveBeenCalledOnce()
  expect(pair.survivor?.name).toBe('From the server')
})

it('says which side never came', async () => {
  online()
  vi.spyOn(sync, 'caughtUp').mockResolvedValue()
  const pair = await readPair(db, 'routes', { source: 'gone', survivor: LINKE })
  expect([pair.source, pair.survivor?.id]).toEqual([null, -2])
})

it('does not wait while both are there', async () => {
  online()
  const back = vi.spyOn(sync, 'caughtUp').mockResolvedValue()
  await readPair(db, 'routes', { source: KANTE, survivor: LINKE })
  expect(back).not.toHaveBeenCalled()
})

it('counts what moves over, and the one line that goes', async () => {
  expect(await readCounts(db, ROUTES, false)).toMatchObject({ ascents: 2, topoLinesRemoved: 1 })
})

it('sends the fingerprint of the lines that were counted', async () => {
  const sent = async () => (await readCounts(db, ROUTES, false)) as Counted
  const { topoLines } = await sent()
  await db.execute(`update topo_routes set path = 'M9,9' where nid = 2`)
  // The line that leaves is the one on the source's own block.
  expect(await sent()).toMatchObject({ topoLines })
  await db.execute(`update topo_routes set path = 'M9,9' where nid = 1`)
  expect(await sent()).not.toMatchObject({ topoLines })
})

it('counts a block again after a refusal only when its routes are back, too', async () => {
  online()
  await db.execute('update routes set block_fk = 2 where nid = 1')
  vi.spyOn(sync, 'caughtUp').mockImplementation(async () => {
    await db.execute('update routes set block_fk = 1 where nid = 1')
  })
  const counts = await readCounts(db, { kind: 'blocks', sourceId: 1, survivorId: 2 }, true)
  expect(counts).toMatchObject({ ascents: 2, children: 1, topos: 1 })
})

it('tells a source that is gone from one that could not come back offline', async () => {
  const gone = { ...ROUTES, sourceId: 99 }
  await expect(readCounts(db, gone, false)).rejects.toThrow('not back')
  online()
  expect(await readCounts(db, gone, false)).toBe('source')
})

it('tells when the one to stay is gone', async () => {
  expect(await readCounts(db, { ...ROUTES, survivorId: 99 }, false)).toBe('survivor')
})

const merge = async (kind: 'areas' | 'blocks' | 'routes', ids: [string, string], chosen: Record<string, Choice>) => {
  const { source, survivor } = await readPair(db, kind, { source: ids[0], survivor: ids[1] })
  const form = { isOpen: () => true, onStored: () => undefined }
  // fallow-ignore-next-line code-duplication -- as the route form's: what the device queued
  return saveMerge(db, 'account', { chosen, kind, source: source!, survivor: survivor!, topoLines: 'seen' }, form)
}
const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))

it('merges two routes at once, with the chosen name and the values only the source has', async () => {
  expect(await merge('routes', [KANTE, LINKE], { gradeFk: 'survivor', name: 'source' })).toEqual({ waiting: true })
  expect(await db.getAll('select nid, name, description, grade_fk, rating from routes')).toEqual([
    { description: 'Sit start', grade_fk: 10, name: 'Kante', nid: -2, rating: 2 },
  ])
  expect(await queued()).toEqual([
    {
      args: {
        sourceId: KANTE,
        survivorId: LINKE,
        topoLines: 'seen',
        values: { gradeFk: 10, name: 'Kante' },
        was: { description: null, gradeFk: 10, name: 'Linke Kante' },
      },
      name: 'routes.merge',
    },
  ])
})

it('merges two blocks and names the location by its side', async () => {
  await merge('blocks', [B1, B2], { geolocationFk: 'source' })
  expect(await db.getAll('select nid, name, geolocation_fk from blocks')).toEqual([
    { geolocation_fk: 1, name: 'Cube', nid: 2 },
  ])
  expect((await queued())[0]).toMatchObject({ args: { values: { geolocationFrom: 'source' } }, name: 'blocks.merge' })
})

it('merges two areas', async () => {
  await merge('areas', [S1, S2], { name: 'survivor' })
  expect(await db.getAll('select nid, name, description from areas')).toEqual([
    { description: 'Shady', name: 'Moss wall', nid: 2 },
  ])
  expect(await db.getAll('select distinct area_fk from blocks')).toEqual([{ area_fk: 2 }])
  expect((await queued())[0].name).toBe('areas.merge')
})
