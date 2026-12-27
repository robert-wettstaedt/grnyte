import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { readAscentRoute } from './ascentRoute'

const KARMA = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const OFFLINE = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(
    `insert into routes (id, nid, name, user_grade_fk, user_rating) values (?, 7, 'Karma', 12, 2), (?, -3, '', null, null)`,
    [KARMA, OFFLINE],
  )
})

afterEach(() => remove())

it('finds a route by its number and by its uuid', async () => {
  const karma = { gradeFk: 12, id: KARMA, name: 'Karma', rating: 2 }

  expect(await readAscentRoute(db, '7')).toEqual(karma)
  expect(await readAscentRoute(db, KARMA)).toEqual(karma)
})

it('finds a route made on the device, without a name, a grade or a rating', async () => {
  expect(await readAscentRoute(db, OFFLINE)).toEqual({ gradeFk: null, id: OFFLINE, name: '', rating: null })
})

it('answers null for a route that is not on the device', async () => {
  expect(await readAscentRoute(db, '8')).toBeNull()
  expect(await readAscentRoute(db, 'no-id')).toBeNull()
})
