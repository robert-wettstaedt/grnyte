import { ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { awaitsServer } from './serverCopy'

const UUID = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const ROW = { id: UUID, nid: -5, pending: 1 }

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('4', 4, 'account')`)
  await db.execute(`insert into routes (id, nid, region_fk) values ('route', 3, 1)`)
})

afterEach(() => remove())

it('does not wait for a row made on the device while its create is queued', async () => {
  expect(await awaitsServer(db, 'ascents', ROW, true)).toBe(true)

  await enqueue(
    db,
    'ascents.create',
    ascentQueue,
    { dateTime: '2026-05-01', routeId: '3', type: 'flash', uuid: UUID },
    'account',
  )
  expect(await awaitsServer(db, 'ascents', ROW, true)).toBe(false)
})
