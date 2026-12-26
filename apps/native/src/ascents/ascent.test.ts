import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { FileRow } from '../media/files'
import { deviceDatabase } from '../sync/deviceDatabase.harness'
import { ASCENT_FILES_SQL, ASCENT_ROUTE_SQL, ASCENTS_SQL, toAscents, type AscentRecord } from './ascent'

let db: PowerSyncDatabase
let remove: () => Promise<void>

const SEED = [
  `insert into users (id, nid, username) values ('u7', 7, 'anna')`,
  `insert into ascents (id, uuid, nid, created_by, date_time, grade_fk, humidity, notes, pending, rating, region_fk,
     route_fk, temperature, type) values
    ('s1', 's1', 1, 7, '2026-12-03', 12, 45, ' Heel hook ', null, 2, 1, 5, 8, 'flash'),
    ('s2', 's2', 2, 9, '2026-11-28', null, null, null, null, null, 1, 5, null, 'attempt'),
    ('s3', 's3', -9, 8, '2026-12-24', null, null, null, 1, null, 1, 5, null, 'dab'),
    ('s4', 's4', 4, 7, '2026-12-01', null, null, null, null, null, 1, 6, null, 'repeat')`,
  `insert into files (id, path, created_at, created_by, ascent_fk, width, height) values
    ('f1', '/1.jpg', '2026-12-03T10:00:00Z', 7, 1, 400, 300), ('f2', '/2.jpg', '2026-12-04T10:00:00Z', 7, 1, 400, 300),
    ('f3', '/3.jpg', '2026-12-01T10:00:00Z', 7, 4, 400, 300), ('f4', '/4.jpg', '2026-12-01T10:00:00Z', 7, null, 1, 1)`,
]

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase(SEED))
})
afterEach(() => remove())

const read = async (route: number, membersSynced = false) =>
  toAscents(
    await db.getAll<AscentRecord>(ASCENTS_SQL, [route]),
    await db.getAll<FileRow>(ASCENT_FILES_SQL, [route]),
    membersSynced,
  )

it('reads the ascents of one route only, each with its climber and its own files, newest file first', async () => {
  const ascents = await read(5)
  expect(ascents.map(({ id }) => id).sort()).toEqual([-9, 1, 2])
  const first = ascents.find(({ id }) => id === 1)
  expect(first).toMatchObject({
    climber: 'anna',
    createdBy: 7,
    dateTime: Date.UTC(2026, 11, 3),
    gradeFk: 12,
    humidity: 45,
    notes: 'Heel hook',
    pending: false,
    rating: 2,
    regionFk: 1,
    temperature: 8,
    type: 'flash',
    uuid: 's1',
  })
  expect(first?.files.map(({ id }) => id)).toEqual(['f2', 'f1'])
})

it('waits for a name until every member has arrived: then a missing one is a former member', async () => {
  expect((await read(5)).find(({ id }) => id === 2)?.climber).toBeUndefined()
  const settled = await read(5, true)
  expect(settled.find(({ id }) => id === 2)?.climber).toBeNull()
  expect(settled.find(({ id }) => id === 1)?.climber).toBe('anna')
})

it('marks an ascent that waits to upload, and reads an unknown type as a try', async () => {
  expect((await read(5)).find(({ id }) => id === -9)).toMatchObject({
    files: [],
    notes: '',
    pending: true,
    type: 'attempt',
  })
})

it('finds the route of an ascent', async () => {
  expect(await db.getOptional(ASCENT_ROUTE_SQL, [4])).toEqual({ route_fk: 6 })
  expect(await db.getOptional(ASCENT_ROUTE_SQL, [99])).toBeNull()
})
