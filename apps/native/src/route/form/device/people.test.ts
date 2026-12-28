import { expect, it, onTestFinished } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { PEOPLE_SQL } from './people'

it('reads the first ascensionists of one region, with the usernames that are on the device', async () => {
  const { db, remove } = await deviceDatabase()
  onTestFinished(remove)
  await db.execute(`insert into users (id, nid, username) values (uuid(), 5, 'ada_l')`)
  await db.execute(`insert into first_ascensionists (id, nid, name, user_fk, region_fk) values
    (uuid(), 1, 'Ada', 5, 1), (uuid(), 2, 'Bea', null, 1), (uuid(), 3, 'Gone', 6, 1), (uuid(), 4, 'Elsewhere', null, 2)`)

  expect(await db.getAll(PEOPLE_SQL, [1])).toEqual([
    { name: 'Ada', userFk: 5, username: 'ada_l' },
    { name: 'Bea', userFk: null, username: null },
    { name: 'Gone', userFk: 6, username: null },
  ])
})
