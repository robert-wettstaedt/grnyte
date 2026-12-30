import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { deleteAscent } from '../deleteAscent'
import { logAscent } from '../form/device/logAscent'
import { OWN_ASCENTS_SQL, ownTypesOf, type OwnAscent } from './ownTypes'

const ROUTE = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const UUID = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const FORM = { isOpen: () => true, onStored: () => {} }

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into users (id, nid, auth_user_fk) values ('u1', 1, 'reader'), ('u2', 2, 'other')`,
    `insert into routes (id, nid, region_fk) values ('${ROUTE}', 5, 1)`,
    `insert into ascents (id, nid, created_by, route_fk, type) values
      ('a1', 1, 1, 1, 'flash'), ('a2', 2, 1, 1, 'attempt'), ('a3', 3, 2, 2, 'redpoint'), ('a4', 4, 1, 3, 'hangdog')`,
  ]))
})
afterEach(() => remove())

const types = async () => Object.fromEntries(ownTypesOf(await db.getAll<OwnAscent>(OWN_ASCENTS_SQL, ['reader'])))

it("answers the reader's best ascent of each route, and nobody else's", async () => {
  // A type of a later version reads as a try, as on the route's page.
  expect(await types()).toEqual({ 1: 'flash', 3: 'attempt' })
})

it('follows an ascent that is logged and deleted without a connection', async () => {
  const values = {
    dateTime: '2026-05-01',
    gradeFk: null,
    humidity: null,
    notes: '',
    rating: null,
    temperature: null,
    type: 'redpoint',
  } as const
  await logAscent(db, { account: 'reader', routeId: ROUTE, uuid: UUID, values }, FORM)
  expect(await types()).toHaveProperty('5', 'redpoint')

  await deleteAscent(db, { account: 'reader', uuid: UUID })
  expect(await types()).not.toHaveProperty('5')
})
