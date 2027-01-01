import { ascentEditQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { addAscent, ASCENT } from './ascent.harness'
import { readEditedAscent } from './editedAscent'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await addAscent(db)
})

afterEach(() => remove())

it('finds an ascent by its number and by its uuid', async () => {
  const ascent = {
    createdBy: 4,
    id: ASCENT,
    nid: 9,
    regionFk: 1,
    route: { gradeFk: null, name: 'Karma', rating: null },
    routeFk: 7,
    values: {
      dateTime: '2026-04-12',
      gradeFk: 11,
      humidity: 60,
      notes: 'Left heel',
      rating: 3,
      temperature: 14,
      type: 'redpoint',
    },
  }

  expect(await readEditedAscent(db, '9', true)).toMatchObject(ascent)
  expect(await readEditedAscent(db, ASCENT, true)).toMatchObject(ascent)
})

it('names a route that is not uploaded yet, and answers null for one that is not on the device', async () => {
  await db.execute(`insert into routes (id, nid, name, region_fk) values (uuid(), -3, 'Offline', 1)`)
  await db.execute('update ascents set route_fk = -3')
  expect(await readEditedAscent(db, '9', true)).toMatchObject({ route: { name: 'Offline' } })

  await db.execute('delete from routes')
  expect(await readEditedAscent(db, '9', true)).toMatchObject({ nid: 9, route: null })
})

it('reads what an ascent does not have as nothing, never as undefined', async () => {
  await db.execute(
    'update ascents set grade_fk = null, humidity = null, notes = null, rating = null, temperature = null',
  )

  expect((await readEditedAscent(db, '9', true))?.values).toStrictEqual({
    dateTime: '2026-04-12',
    gradeFk: null,
    humidity: null,
    notes: '',
    rating: null,
    temperature: null,
    type: 'redpoint',
  })
})

it('reads a type that a later version adds as a try, as the rows do', async () => {
  await db.execute(`update ascents set type = 'project'`)

  expect((await readEditedAscent(db, '9', true))?.values.type).toBe('attempt')
})

it('answers null for an ascent that is not on the device', async () => {
  expect(await readEditedAscent(db, '8', true)).toBeNull()
})

it("waits for the server's copy while the row holds a refused value, but not offline", async () => {
  await db.execute('update ascents set pending = 1')
  await db.execute(`insert into refused_rows (id) values ('ascents:9')`)

  expect(await readEditedAscent(db, '9', true)).toBeUndefined()
  expect(await readEditedAscent(db, '9', false)).toMatchObject({ nid: 9 })
})

it('does not wait while an edit of it is queued', async () => {
  const args = { dateTime: '2026-04-12', id: '9', notes: 'Toe', routeId: '7', type: 'redpoint' } as const
  await enqueue(db, 'ascents.update', ascentEditQueue, { ...args, was: { notes: 'Left heel' } }, 'account')
  await db.execute(`insert into refused_rows (id) values ('ascents:9')`)

  expect(await readEditedAscent(db, ASCENT, true)).toMatchObject({ values: { notes: 'Toe' } })
})
