import { routeQueue } from '@grnyte/shared/entities/guidebook/route/queue'
import { ascentEditQueue, ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { createUploader, enqueue } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { awaitsServer } from './serverCopy'

const UUID = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('4', 4, 'account')`)
  await db.execute(`insert into routes (id, nid, block_fk, name, region_fk) values ('route', 3, 1, 'Karma', 1)`)
})

afterEach(() => remove())

/** Sends what is queued; the server accepts or refuses each write in turn. */
async function upload(...accepted: boolean[]) {
  const send = async () => {
    const ok = accepted.shift()!
    return { json: {}, ok, status: ok ? 200 : 400 }
  }
  await createUploader({ entries: nativeQueueable, send })(db)
}
const editRoute = (name: string) =>
  enqueue(db, 'routes.update', routeQueue, { blockId: '1', id: '3', name, was: { name: 'Karma' } }, 'account')
const log = () =>
  enqueue(
    db,
    'ascents.create',
    ascentQueue,
    { dateTime: '2026-05-01', routeId: '3', type: 'flash', uuid: UUID },
    'account',
  )
const waits = async (table: 'ascents' | 'routes', online = true) =>
  awaitsServer(db, table, await db.get(`select id, nid, pending from ${table}`), online)
/** The server's copy, which has no `pending`. */
const sync = () => db.execute('update routes set pending = null')

it('does not wait while the write is queued, nor once the server accepted it', async () => {
  await editRoute('Dharma')
  expect(await waits('routes')).toBe(false)

  await upload(true)
  expect(await waits('routes')).toBe(false)
})

it("waits after a refusal until the server's copy is there, but not offline", async () => {
  await editRoute('Dharma')
  await upload(false)
  expect(await waits('routes')).toBe(true)
  expect(await waits('routes', false)).toBe(false)

  await sync()
  expect(await waits('routes')).toBe(false)
})

it('still waits when a later edit on top of the refused values was accepted', async () => {
  await editRoute('Dharma')
  await upload(false)
  await editRoute('Samsara')
  expect(await waits('routes')).toBe(false)

  await upload(true)
  expect(await waits('routes')).toBe(true)
})

it('does not wait for an edit accepted after the refused values were gone', async () => {
  await editRoute('Dharma')
  await upload(false)
  await sync()
  await editRoute('Samsara')
  await upload(true)

  expect(await waits('routes')).toBe(false)
})

it('does not wait for a row made on the device, queued or accepted', async () => {
  await log()
  expect(await waits('ascents')).toBe(false)

  await upload(true)
  expect(await waits('ascents')).toBe(false)
})

it('waits for a refused one with its edit, until both are accepted', async () => {
  await log()
  const edit = {
    dateTime: '2026-05-01',
    id: UUID,
    notes: 'Toe',
    routeId: '3',
    type: 'flash',
    was: { notes: '' },
  } as const
  await enqueue(db, 'ascents.update', ascentEditQueue, edit, 'account')
  await upload(false)
  expect(await waits('ascents')).toBe(true)

  await log()
  await enqueue(db, 'ascents.update', ascentEditQueue, edit, 'account')
  await upload(true, true)
  expect(await waits('ascents')).toBe(false)
})
