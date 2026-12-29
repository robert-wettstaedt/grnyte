import { ascentEditQueue, ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { createUploader, enqueue, queuedIntents } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { deviceDatabase } from '../sync/deviceDatabase.harness'
import { deleteAscent } from './deleteAscent'
import { addAscent, ASCENT } from './form/device/ascent.harness'

const OFFLINE = '3e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await addAscent(db)
})

afterEach(() => remove())

it('takes an ascent away at once and queues its delete', async () => {
  await deleteAscent(db, { account: 'account', uuid: ASCENT })

  expect(await db.getAll('select id from ascents')).toEqual([])
  expect(await queuedIntents(db)).toMatchObject([{ args: JSON.stringify({ id: ASCENT }), name: 'ascents.delete' }])
})

it('queues nothing for one that is gone already', async () => {
  await deleteAscent(db, { account: 'account', uuid: ASCENT })
  await deleteAscent(db, { account: 'account', uuid: ASCENT })

  expect(await queuedIntents(db)).toHaveLength(1)
})

it('never sends one that was logged, edited and deleted offline', async () => {
  const args = { dateTime: '2026-05-01', routeId: '7', type: 'flash' } as const
  await enqueue(db, 'ascents.create', ascentQueue, { ...args, uuid: OFFLINE }, 'account')
  const edit = { ...args, id: OFFLINE, notes: 'Toe', was: { notes: '' } }
  await enqueue(db, 'ascents.update', ascentEditQueue, edit, 'account')
  await deleteAscent(db, { account: 'account', uuid: OFFLINE })
  const send = vi.fn()
  await createUploader({ entries: nativeQueueable, send })(db)

  expect(await db.getAll('select id from ascents')).toEqual([{ id: ASCENT }])
  expect(send).not.toHaveBeenCalled()
  expect(await queuedIntents(db)).toEqual([])
})
