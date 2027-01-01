import { blockQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { pinOf, readEditedBlock, readLocatedBlock } from './editedBlock'

const ARCH = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'
const UNNAMED = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(
    `insert into blocks (id, nid, name, description, area_fk, region_fk, "order") values
      (?, 7, 'The Arch', 'Bad landing', 3, 1, 0), (?, -3, null, null, 3, 2, 1)`,
    [ARCH, UNNAMED],
  )
})

afterEach(() => remove())

it('finds a block by its number and by its uuid', async () => {
  const arch = { description: 'Bad landing', name: 'The Arch', regionFk: 1 }

  expect(await readEditedBlock(db, '7', true)).toMatchObject(arch)
  expect(await readEditedBlock(db, ARCH, true)).toMatchObject(arch)
})

it('reads a block without a name as an empty one, not as its number', async () => {
  expect(await readEditedBlock(db, UNNAMED, true)).toMatchObject({ description: '', name: '', regionFk: 2 })
})

it('answers null for a block that is not on the device', async () => {
  expect(await readEditedBlock(db, '8', true)).toBeNull()
})

it("waits for the server's copy while the row holds a refused value, but not offline", async () => {
  await db.execute('update blocks set pending = 1 where nid = 7')
  await db.execute(`insert into refused_rows (id) values ('blocks:7')`)

  expect(await readEditedBlock(db, '7', true)).toBeUndefined()
  expect(await readEditedBlock(db, '7', false)).toMatchObject({ name: 'The Arch' })
})

it('does not wait while an edit of it is queued', async () => {
  await enqueue(
    db,
    'blocks.update',
    blockQueue,
    { areaId: '3', id: '7', name: 'Arch', was: { name: 'The Arch' } },
    'account',
  )
  await db.execute(`insert into refused_rows (id) values ('blocks:7')`)

  expect(await readEditedBlock(db, ARCH, true)).toMatchObject({ name: 'Arch' })
})

const addSpot = (estimated: number) =>
  db.execute(
    'insert into geolocations (id, nid, lat, long, estimated, block_fk, region_fk) values (uuid(), 4, 50.5, 8.25, ?, 7, 1)',
    [estimated],
  )
/** By its number and by its uuid. */
const pins = async () => {
  const rows = [await readEditedBlock(db, '7', true), await readEditedBlock(db, ARCH, true)]
  return rows.map((row) => row && pinOf(row))
}

it.each([
  [0, false],
  [1, true],
])('reads the location with its mark as a rough guess: %i', async (stored, estimated) => {
  await addSpot(stored)
  await db.execute('update blocks set geolocation_fk = 4 where nid = 7')

  expect(await pins()).toEqual(Array(2).fill({ estimated, lat: 50.5, long: 8.25 }))
})

it('tells a block without a location from one whose location is not on the device', async () => {
  await addSpot(0)
  expect(await pins()).toEqual([null, null])

  await db.execute('update blocks set geolocation_fk = 5 where nid = 7')
  expect(await pins()).toEqual([undefined, undefined])
})

it('reads a location that was set offline and is not uploaded', async () => {
  const args = { areaId: '3', estimated: 'true', id: '7', lat: '50.5', long: '8.25', was: { pin: null } }
  await enqueue(db, 'blocks.update', blockQueue, args, 'account')

  expect(await pins()).toEqual(Array(2).fill({ estimated: true, lat: 50.5, long: 8.25 }))
})

it('waits, for the map alone, while the location is not on the device', async () => {
  await db.execute('update blocks set geolocation_fk = 5 where nid = 7')
  expect(await readLocatedBlock(db, '7', true)).toBeUndefined()

  await db.execute('update blocks set geolocation_fk = null where nid = 7')
  expect(await readLocatedBlock(db, '7', true)).toMatchObject({ name: 'The Arch' })
  expect(await readLocatedBlock(db, '8', true)).toBeNull()
})
