import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { beforeEach, expect, it } from 'vitest'
import { offlineDevice, OPEN } from '../../../../forms/refused/refused.harness'
import { createArea, readRefusedArea } from './newArea'

const UUID = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const OFFLINE_PARENT = '2e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'
const account = 'account'

const { device, notices, refuse } = offlineDevice(async (db) => {
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
  await db.execute(`insert into areas (id, nid, name, region_fk) values ('a3', 3, 'Forest', 1)`)
  await db.execute(`insert into areas (id, nid, name, region_fk, pending) values (?, -4, 'Fresh', 1, 1)`, [
    OFFLINE_PARENT,
  ])
})
let db: PowerSyncDatabase
beforeEach(() => {
  ;({ db } = device)
})

const values = { description: 'By the stream', name: 'North' }
const add = (parent: string | undefined, change: Partial<typeof values> = {}, regionFk: null | number = 1) =>
  createArea(
    db,
    { account, parent, regionFk: regionFk ?? undefined, uuid: UUID, values: { ...values, ...change } },
    OPEN,
  )
/** The args of what waits for the server, each under its write's name. */
const queued = async () =>
  (await queuedIntents(db)).map((write) => ({ [write.name]: JSON.parse(write.args) as Record<string, unknown> }))
const made = () =>
  db.getOptional('select name, description, parent_fk, region_fk, pending from areas where id = ?', [UUID])

it('shows the area under its parent at once and queues it for the server', async () => {
  expect(await add('3')).toEqual({ waiting: true })

  expect(await made()).toEqual({ description: 'By the stream', name: 'North', parent_fk: 3, pending: 1, region_fk: 1 })
  expect(await queued()).toEqual([{ 'areas.create': { ...values, parentFk: '3', regionFk: '1', uuid: UUID } }])
})

it('names a parent made on the device by its uuid', async () => {
  await add('-4')

  expect(await queued()).toMatchObject([{ 'areas.create': { parentFk: OFFLINE_PARENT } }])
  expect(await made()).toMatchObject({ parent_fk: -4 })
})

it('adds an area at the top of the region chosen', async () => {
  await add(undefined, {}, 2)

  expect(await made()).toMatchObject({ parent_fk: null, region_fk: 2 })
  expect(await queued()).toMatchObject([{ 'areas.create': { parentFk: '', regionFk: '2' } }])
})

it('refuses a name of two characters at its field and queues nothing', async () => {
  expect(await add('3', { name: ' No ' })).toEqual({
    refusal: { code: 'form_charsMin', field: 'name', params: { count: 3 } },
  })
  expect(await queued()).toEqual([])
})

it('asks for the region at its field', async () => {
  expect(await add(undefined, {}, null)).toEqual({ refusal: { code: 'areas_regionRequired', field: 'regionFk' } })
  expect(await queued()).toEqual([])
})

it('says so when the parent is gone', async () => {
  await db.execute('delete from areas where nid = 3')

  expect(await add('3')).toEqual({ refusal: { code: 'areas_notFound' } })
})

it('reads a refused area as the form opens it, its name marked', async () => {
  await add(undefined, {}, 2)
  await refuse(undefined, 'name')
  const [{ id }] = (await notices()) as { id: string }[]

  expect(await readRefusedArea(db, id)).toMatchObject({
    reason: { at: { field: 'name', message: 'Nope.' } },
    uuid: UUID,
    values: { description: 'By the stream', name: 'North', regionFk: 2 },
  })
  expect(await readRefusedArea(db, 'unknown')).toBeUndefined()
  expect(await readRefusedArea(db, undefined)).toBeUndefined()
})
