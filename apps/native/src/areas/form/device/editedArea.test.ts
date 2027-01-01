import { areaQueue } from '@grnyte/shared/entities/guidebook/area/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { readEditedArea } from './editedArea'

const NORTH = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const OFFLINE = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(
    `insert into areas (id, nid, name, description, parent_fk, region_fk, type) values
      (?, 7, 'North', 'Park at the barrier', 3, 1, 'sector'), (?, -3, 'New', null, null, 2, 'area')`,
    [NORTH, OFFLINE],
  )
})

afterEach(() => remove())

const queueEdit = (id: string) =>
  enqueue(db, 'areas.update', areaQueue, { id, name: 'Norths', regionFk: '1', was: { name: 'North' } }, 'account')

it('finds an area by its number and by its uuid', async () => {
  const north = {
    description: 'Park at the barrier',
    id: NORTH,
    name: 'North',
    nid: 7,
    parentFk: 3,
    pending: null,
    regionFk: 1,
    type: 'sector',
  }

  expect(await readEditedArea(db, '7', true)).toEqual(north)
  expect(await readEditedArea(db, NORTH, true)).toEqual(north)
})

it('finds an area made on the device, without a description', async () => {
  expect(await readEditedArea(db, OFFLINE, true)).toMatchObject({
    description: '',
    name: 'New',
    regionFk: 2,
    type: 'area',
  })
})

it('answers null for an area that is not on the device', async () => {
  expect(await readEditedArea(db, '8', true)).toBeNull()
  expect(await readEditedArea(db, 'no-id', true)).toBeNull()
})

it("waits for the server's copy while the row still holds a refused value", async () => {
  await db.execute('update areas set pending = 1 where nid = 7')
  await db.execute(`insert into refused_rows (id) values ('areas:7')`)

  expect(await readEditedArea(db, '7', true)).toBeUndefined()
})

it.each(['7', NORTH])('does not wait while an edit of it is queued by %s', async (id) => {
  await queueEdit(id)
  await db.execute(`insert into refused_rows (id) values ('areas:7')`)

  expect(await readEditedArea(db, '7', true)).toMatchObject({ name: 'Norths' })
  expect(await readEditedArea(db, NORTH, true)).toMatchObject({ name: 'Norths' })
})

it("waits although another area's edit is queued", async () => {
  await db.execute('update areas set pending = 1 where nid = 7')
  await db.execute(`insert into refused_rows (id) values ('areas:7')`)
  await queueEdit(OFFLINE)

  expect(await readEditedArea(db, '7', true)).toBeUndefined()
})

it('does not wait offline, where no copy will come', async () => {
  await db.execute('update areas set pending = 1 where nid = 7')
  await db.execute(`insert into refused_rows (id) values ('areas:7')`)

  expect(await readEditedArea(db, '7', false)).toMatchObject({ name: 'North' })
})
