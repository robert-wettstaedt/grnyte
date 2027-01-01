import { routeQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import { DEFAULT_TAGS } from '@grnyte/shared/entities/membership/region/tags'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { readEditedRoute } from './editedRoute'
import { addKarma, KARMA } from './karma.harness'

const BARE = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await addKarma(db)
  await db.execute('insert into routes (id, nid, block_fk, region_fk) values (?, -3, 4, 2)', [BARE])
  await db.execute(
    `insert into regions (id, nid, name, settings) values
      (uuid(), 1, 'North', '{"tags":["SD","high","crimpy"]}'), (uuid(), 2, 'South', null)`,
  )
})

afterEach(() => remove())

it('finds a route with both its lists by its number and by its uuid', async () => {
  const karma = {
    blockFk: 4,
    regionFk: 1,
    regionTags: ['SD', 'high', 'crimpy'],
    values: {
      description: 'Sit start',
      firstAscensionists: [
        { name: 'Ada', userFk: 5 },
        { name: 'Bea', userFk: null },
      ],
      firstAscentYear: 2019,
      gradeFk: 11,
      name: 'Karma',
      rating: 3,
      tags: ['SD', 'high'],
    },
  }

  expect(await readEditedRoute(db, '7', true)).toMatchObject(karma)
  expect(await readEditedRoute(db, KARMA, true)).toMatchObject(karma)
})

it('reads what a route does not have as nothing, never as undefined', async () => {
  expect((await readEditedRoute(db, BARE, true))?.values).toStrictEqual({
    description: '',
    firstAscensionists: [],
    firstAscentYear: null,
    gradeFk: null,
    name: '',
    rating: null,
    tags: [],
  })
})

it('offers the tags every region starts with until the region has its own, and none when they are unreadable', async () => {
  expect(await readEditedRoute(db, BARE, true)).toMatchObject({ regionTags: DEFAULT_TAGS })

  await db.execute(`update regions set settings = '{' where nid = 2`)
  expect(await readEditedRoute(db, BARE, true)).toMatchObject({ regionTags: [] })
})

it('answers null for a route that is not on the device', async () => {
  expect(await readEditedRoute(db, '8', true)).toBeNull()
})

it("waits for the server's copy while the row holds a refused value, but not offline", async () => {
  await db.execute('update routes set pending = 1 where nid = 7')
  await db.execute(`insert into refused_rows (id) values ('routes:7')`)

  expect(await readEditedRoute(db, '7', true)).toBeUndefined()
  expect(await readEditedRoute(db, '7', false)).toMatchObject({ values: { name: 'Karma' } })
})

it('does not wait while an edit of it is queued', async () => {
  await enqueue(
    db,
    'routes.update',
    routeQueue,
    { blockId: '4', id: '7', tags: ['SD'], was: { tags: ['SD', 'high'] } },
    'account',
  )
  await db.execute(`insert into refused_rows (id) values ('routes:7')`)

  expect(await readEditedRoute(db, KARMA, true)).toMatchObject({ values: { tags: ['SD'] } })
})
