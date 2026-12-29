import { dayCounts, groupByDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { gradeCounts } from '@grnyte/shared/entities/logbook/ascent/summary/grades'
import { deriveProjects } from '@grnyte/shared/entities/logbook/ascent/summary/projects'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { m } from '../../paraglide/messages'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { countedOf, LOGBOOK_SQL, toLogbook, type LogbookRecord } from './logbook'

const SEED = [
  `insert into users (id, nid, auth_user_fk, username) values ('u7', 7, 'reader', 'anna'), ('u8', 8, 'other', 'ben')`,
  `insert into areas (id, nid, name) values ('a1', 1, 'North')`,
  `insert into blocks (id, nid, name, "order", area_fk) values ('b1', 1, 'Prow', 0, 1), ('b2', 2, '', 2, 99)`,
  `insert into routes (id, nid, name, block_fk, grade_fk, rating, user_grade_fk, user_rating) values
    ('r5', 5, 'Karma', 1, 3, 1, 12, 3), ('r6', 6, null, 2, 3, 1, null, null), ('r7', 7, 'Alone', 99, null, null, 4, null)`,
  `insert into ascents (id, uuid, nid, created_by, date_time, grade_fk, pending, rating, region_fk, route_fk, type, created_at) values
    ('s1', 's1', 1, 7, '2026-12-03', 11, null, 2, 1, 5, 'flash', '2026-12-04T09:00:00Z'),
    ('s2', 's2', 2, 8, '2026-12-03', null, null, null, 1, 5, 'flash', null),
    ('s3', 's3', -9, 7, '2026-12-24', null, 1, null, 1, 6, 'attempt', null),
    ('s4', 's4', 4, 7, '2026-12-01', null, null, null, 1, 7, 'repeat', null),
    ('s5', 's5', 5, 7, '2026-12-02', null, null, null, 1, 98, 'repeat', null)`,
  `insert into files (id, path, created_at, created_by, ascent_fk) values
    ('f1', '/1.jpg', '2026-12-03T10:00:00Z', 7, 1), ('f2', '/2.jpg', '2026-12-04T10:00:00Z', 7, 1),
    ('f3', '/3.jpg', '2026-12-03T10:00:00Z', 8, 2), ('f4', '/4.jpg', '2026-12-25T10:00:00Z', 7, 4),
    ('f5', '/5.jpg', '2026-12-05T10:00:00Z', 7, 5)`,
]

let db: PowerSyncDatabase
let remove: () => Promise<void>
beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase(SEED))
})
afterEach(() => remove())

const read = async () => {
  const logbook = toLogbook(await db.getAll<LogbookRecord>(LOGBOOK_SQL, ['reader']))
  return new Map(logbook.map((ascent) => [ascent.id, ascent]))
}

describe('the person’s own ascents', () => {
  it('holds theirs and nobody else’s, without one whose route is gone', async () => {
    expect([...(await read()).keys()].sort()).toEqual([-9, 1, 4])
  })

  it('names the route with its community grade and stars, beside the climber’s own', async () => {
    expect((await read()).get(1)).toMatchObject({
      climber: 'anna',
      createdAt: Date.UTC(2026, 11, 4, 9),
      dateTime: Date.UTC(2026, 11, 3),
      gradeFk: 11,
      rating: 2,
      route: { gradeFk: 12, id: 5, name: 'Karma', places: ['North', 'Prow'], rating: 3 },
      type: 'flash',
    })
  })

  it('names a route and a block without a name, and only the places that are on the device', async () => {
    const logbook = await read()
    expect(logbook.get(-9)?.route).toEqual({
      gradeFk: undefined,
      id: 6,
      name: m.common_unnamed(),
      places: [`${m.common_block()} 3`],
      rating: undefined,
    })
    expect(logbook.get(4)?.route).toMatchObject({ name: 'Alone', places: [] })
  })

  it('holds an ascent that waits to upload', async () => {
    expect((await read()).get(-9)).toMatchObject({ pending: true, uuid: 's3' })
  })

  it('gives each ascent its own photos, newest first, and nobody else’s', async () => {
    const logbook = await read()
    expect(logbook.get(1)?.files.map(({ id, uploader }) => [id, uploader])).toEqual([
      ['f2', 'anna'],
      ['f1', 'anna'],
    ])
    expect(logbook.get(4)?.files.map(({ id }) => id)).toEqual(['f4'])
    expect(logbook.get(-9)?.files).toEqual([])
  })
})

it('can be counted by the shared rules', async () => {
  await db.execute(
    `insert into ascents (id, uuid, nid, created_by, date_time, region_fk, route_fk, type) values
      ('s6', 's6', 10, 7, '2026-12-20', 1, 6, 'attempt'), ('s7', 's7', 11, 7, '2026-12-24', 1, 5, 'repeat')`,
  )
  const days = groupByDay([...(await read()).values()])
  const counted = countedOf(days)
  // Karma was flashed and repeated, Alone repeated.
  expect(gradeCounts(counted, false)).toEqual(
    new Map([
      [4, 1],
      [12, 1],
    ]),
  )
  expect(deriveProjects(counted)).toEqual({
    completed: [],
    open: [{ lastSession: Date.UTC(2026, 11, 24), routeFk: 6, sessions: 2 }],
  })
  expect(dayCounts(days).get(Date.UTC(2026, 11, 24))).toBe(2)
})
