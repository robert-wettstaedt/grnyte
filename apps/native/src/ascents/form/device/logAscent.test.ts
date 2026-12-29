import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { logAscent } from './logAscent'

const ROUTE = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const UUID = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const LEAST = {
  dateTime: '2026-05-01',
  gradeFk: null,
  humidity: null,
  notes: '',
  rating: null,
  temperature: null,
  type: 'flash',
} as const

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('4', 4, 'account')`)
  await db.execute(`insert into routes (id, nid, region_fk) values (?, -3, 1)`, [ROUTE])
})

afterEach(() => remove())

const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))
const ascents = () =>
  db.getAll(
    'select id, date_time, grade_fk, humidity, notes, rating, route_fk, temperature, type, created_by from ascents',
  )
const log = (values: Parameters<typeof logAscent>[1]['values']) =>
  logAscent(db, { account: 'account', routeId: ROUTE, uuid: UUID, values }, { isOpen: () => true, onStored: () => {} })

it('shows the ascent at once and queues it for the server', async () => {
  expect(await log({ ...LEAST, gradeFk: 12, humidity: 45, notes: 'Left heel', rating: 3, temperature: 0 })).toEqual({
    waiting: true,
  })

  expect(await ascents()).toEqual([
    {
      created_by: 4,
      date_time: '2026-05-01',
      grade_fk: 12,
      humidity: 45,
      id: UUID,
      notes: 'Left heel',
      rating: 3,
      route_fk: -3,
      temperature: 0,
      type: 'flash',
    },
  ])
  expect(await queued()).toEqual([
    {
      args: {
        dateTime: '2026-05-01',
        gradeFk: '12',
        humidity: '45',
        notes: 'Left heel',
        rating: '3',
        routeId: ROUTE,
        temperature: '0',
        type: 'flash',
        uuid: UUID,
      },
      name: 'ascents.create',
    },
  ])
})

it('leaves out what is empty', async () => {
  await log(LEAST)

  expect(await ascents()).toMatchObject([
    { grade_fk: null, humidity: null, notes: null, rating: null, temperature: null },
  ])
  expect((await queued())[0].args).toEqual({ dateTime: '2026-05-01', routeId: ROUTE, type: 'flash', uuid: UUID })
})

it('finds a route that was uploaded while the form was open', async () => {
  await db.execute('update routes set nid = 7 where id = ?', [ROUTE])
  await log(LEAST)

  expect(await ascents()).toMatchObject([{ route_fk: 7 }])
})

it('says that the route is gone, and queues nothing', async () => {
  await db.execute('delete from routes where id = ?', [ROUTE])

  expect(await log(LEAST)).toEqual({ refusal: { code: 'routes_notFound' } })
  expect(await queued()).toEqual([])
})

it('makes one ascent of a form that is saved twice', async () => {
  await log(LEAST)
  await log({ ...LEAST, type: 'redpoint' })

  expect(await ascents()).toMatchObject([{ id: UUID, type: 'redpoint' }])
})
