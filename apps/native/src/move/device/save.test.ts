import { offBlockLinesFingerprint, offBlockLinesOnDevice } from '@grnyte/shared/entities/device/offBlockLines'
import { createUploader, queuedIntents, type Sender } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { storeMove } from './save'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into areas (id, nid, name, parent_fk, region_fk, type) values
      ('${id(1)}', 1, 'Valley', null, 1, 'area'), ('${id(2)}', 2, 'Side valley', 1, 1, 'area'),
      ('${id(3)}', 3, 'North', 1, 1, 'sector'), ('${id(4)}', 4, 'South', 1, 1, 'sector')`,
    `insert into blocks (id, nid, name, area_fk, region_fk, "order") values
      ('${id(11)}', 11, 'First', 3, 1, 0), ('${id(12)}', 12, 'Second', 3, 1, 1), ('${id(13)}', 13, 'Third', 3, 1, 2),
      ('${id(14)}', 14, 'Other', 4, 1, 0)`,
    `insert into routes (id, nid, name, block_fk, region_fk) values ('${id(21)}', 21, 'Line', 12, 1)`,
    `insert into topos (id, nid, block_fk, region_fk) values ('${id(31)}', 31, 12, 1)`,
    `insert into topo_routes (id, nid, topo_fk, route_fk, path, region_fk) values ('${id(41)}', 41, 31, 21, 'M0,0', 1)`,
    ...['areas', 'blocks', 'routes'].map((table) => `update ${table} set uuid = id`),
  ]))
})
afterEach(() => remove())

const parent = async (table: 'areas' | 'blocks' | 'routes', column: string, nid: number) =>
  (await db.get<{ parent: null | number }>(`select ${column} as parent from ${table} where nid = ?`, [nid])).parent
const order = async (area: number) =>
  (await db.getAll<{ nid: number }>('select nid from blocks where area_fk = ? order by "order"', [area])).map(
    ({ nid }) => nid,
  )
const lines = () => offBlockLinesOnDevice(db, [21], 14)
const drawn = async () => (await db.getAll('select id from topo_routes where route_fk = 21')).length
const sent = async () =>
  (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args) as Record<string, unknown>, name }))

/** Sends what is queued, which the server answers with `data`, or refuses. Answers the write each one takes back. */
const upload = async (data?: unknown) => {
  const undone: unknown[] = []
  const send: Sender = async (body) => {
    undone.push((JSON.parse(body) as { args: { undoes?: string } }).args.undoes)
    return data == null
      ? { json: { message: 'Nope.' }, ok: false, status: 409 }
      : { json: { data }, ok: true, status: 200 }
  }
  await createUploader({ entries: nativeQueueable, send })(db)
  return undone
}

const block = { lines: [], moving: { ids: [12], kind: 'block' as const }, to: 4 }

it('shows an area at the top level at once, and puts it back', async () => {
  const stored = await storeMove(db, 'me', { lines: [], moving: { ids: [2], kind: 'area' }, to: null })
  expect(await parent('areas', 'parent_fk', 2)).toBeNull()
  expect(await sent()).toEqual([
    { args: { areaIds: [id(2)], parentId: null, was: { [id(2)]: id(1) } }, name: 'areas.move' },
  ])

  expect(await stored.undo?.()).toBe('done')
  expect(await parent('areas', 'parent_fk', 2)).toBe(1)
})

it('puts a block back into its slot, and the server never gets the move', async () => {
  const stored = await storeMove(db, 'me', block)
  expect([await order(3), await order(4)]).toEqual([
    [11, 13],
    [14, 12],
  ])

  await stored.undo?.()
  expect([await order(3), await order(4)]).toEqual([[11, 12, 13], [14]])
  // Only the way back goes, which changes nothing there.
  expect(await upload({})).toEqual([expect.any(String)])
})

it('goes back to what the server answered once the move was sent', async () => {
  const stored = await storeMove(db, 'me', block)
  await upload({ previous: [{ areaId: 3, order: [12, 11, 13] }] })

  await stored.undo?.()
  expect((await sent()).map(({ args }) => args)).toMatchObject([
    { areaId: 3, blockIds: [12], restoreOrder: [12, 11, 13], was: { 12: id(4) } },
  ])
  expect(await order(3)).toEqual([12, 11, 13])
})

it('sends the lines that were asked about, and brings them back before the move is sent', async () => {
  const asked = await lines()
  const stored = await storeMove(db, 'me', { lines: asked, moving: { ids: [21], kind: 'route' }, to: 14 })
  expect(asked).toHaveLength(1)
  expect((await sent())[0].args).toMatchObject({ blockId: id(14), topoLines: offBlockLinesFingerprint(asked) })
  expect([await parent('routes', 'block_fk', 21), await drawn()]).toEqual([14, 0])

  expect(await stored.undo?.()).toBe('done')
  expect([await parent('routes', 'block_fk', 21), await drawn()]).toEqual([12, 1])
})

it('moves several blocks in the order they are given, and one Undo brings all back', async () => {
  const stored = await storeMove(db, 'me', { lines: [], moving: { ids: [13, 11], kind: 'block' }, to: 4 })
  expect([await order(3), await order(4)]).toEqual([[12], [14, 13, 11]])
  expect(await sent()).toMatchObject([{ args: { blockIds: [id(13), id(11)] }, name: 'blocks.move' }])

  expect(await stored.undo?.()).toBe('done')
  expect([await order(3), await order(4)]).toEqual([[11, 12, 13], [14]])
})

it('sends the lines of every route that moves', async () => {
  await db.execute(
    `insert into routes (id, nid, uuid, name, block_fk, region_fk) values ('${id(22)}', 22, '${id(22)}', 'Two', 12, 1)`,
  )
  await db.execute(
    `insert into topo_routes (id, nid, topo_fk, route_fk, path, region_fk) values ('${id(42)}', 42, 31, 22, 'M1,1', 1)`,
  )
  const asked = await offBlockLinesOnDevice(db, [21, 22], 14)
  expect(asked).toHaveLength(2)
  const stored = await storeMove(db, 'me', { lines: asked, moving: { ids: [21, 22], kind: 'route' }, to: 14 })
  expect((await sent())[0].args).toMatchObject({
    routeIds: [id(21), id(22)],
    topoLines: offBlockLinesFingerprint(asked),
  })

  expect(await stored.undo?.()).toBe('done')
  expect([await parent('routes', 'block_fk', 21), await parent('routes', 'block_fk', 22)]).toEqual([12, 12])
})

it('leaves a route where it is once the server took its lines', async () => {
  const stored = await storeMove(db, 'me', { lines: await lines(), moving: { ids: [21], kind: 'route' }, to: 14 })
  await upload({ linesRemoved: 1, previous: [{ blockId: 12, id: 21 }] })

  expect(await stored.undo?.()).toBe('lines-gone')
  expect(await sent()).toEqual([])
})

it('has nothing to take back once the move was refused', async () => {
  const stored = await storeMove(db, 'me', block)
  await upload()

  expect(await stored.undo?.()).toBe('done')
  expect(await sent()).toEqual([])
})

it('offers no Undo into a parent that is gone', async () => {
  await db.execute('delete from areas where nid = 1')
  expect((await storeMove(db, 'me', { lines: [], moving: { ids: [2], kind: 'area' }, to: null })).undo).toBeUndefined()
})

it('keeps the answer only while an Undo is offered', async () => {
  const pins = () => db.getAll('select id from undo_pins')
  const stored = await storeMove(db, 'me', block)
  expect(await pins()).toHaveLength(1)
  await stored.release()
  expect(await pins()).toEqual([])
})

it('counts as stored, without an Undo, when the answer cannot be kept for one', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const execute = db.execute.bind(db)
  vi.spyOn(db, 'execute').mockImplementation((sql, params) =>
    sql.includes('undo_pins') ? Promise.reject(new Error('disk full')) : execute(sql, params),
  )
  const stored = await storeMove(db, 'me', block)
  expect(stored.undo).toBeUndefined()
  expect(await order(4)).toEqual([14, 12])
  expect(logged).toHaveBeenCalledOnce()
  vi.restoreAllMocks()
})
