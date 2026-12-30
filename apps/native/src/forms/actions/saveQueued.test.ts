import { ascentQueue } from '@grnyte/shared/entities/logbook/ascent/queue'
import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDBListener } from '@powersync/common'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { m } from '../../paraglide/messages'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { saveQueued } from './saveQueued'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('4', 4, 'account')`)
  await db.execute(`insert into routes (id, nid, region_fk) values ('7', 7, 1)`)
})

afterEach(async () => {
  vi.restoreAllMocks()
  onStored.mockReset()
  await remove()
})

const onStored = vi.fn()
const save = (isOpen = () => true, wait?: number) =>
  saveQueued(
    db,
    {
      account: 'account',
      args: { dateTime: '2026-05-01', routeId: '7', type: 'flash', uuid: '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74' },
      entry: ascentQueue,
      name: 'ascents.create',
    },
    { isOpen, onStored },
    wait,
  )

const online = () => vi.spyOn(db.currentStatus, 'connected', 'get').mockReturnValue(true)
/** Offline is a failed attempt: until the first one ends, the server may still answer. */
const offline = () => {
  vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
}
const outcomes = () => db.getAll<{ status: string }>('select status from write_outcomes')

/** The server's answer to the write, once it is queued. */
async function answer(
  status: string,
  message: null | string = null,
  field: null | string = null,
  conflicts: null | string = null,
) {
  const id = await vi.waitFor(async () => {
    const [intent] = await queuedIntents(db)
    expect(intent).toBeDefined()
    return intent.id
  })
  await db.execute('insert into write_outcomes (id, status, message, field, conflicts) values (?, ?, ?, ?, ?)', [
    id,
    status,
    message,
    field,
    conflicts,
  ])
}

it('is stored and waiting at once without a connection', async () => {
  offline()
  // Longer than the test may take: it passes only without waiting.
  expect(await save(undefined, 120_000)).toEqual({ waiting: true })
  expect(await queuedIntents(db)).toHaveLength(1)
})

it('waits for the answer while the sync is still connecting', async () => {
  const saving = save()
  await answer('refused', 'routes_notFound')

  expect(await saving).toMatchObject({ refusal: { code: 'refused' } })
})

it('tells the form once the write is stored, before the answer', async () => {
  online()
  const saving = save()
  expect(onStored).not.toHaveBeenCalled()
  await vi.waitFor(() => expect(onStored).toHaveBeenCalledOnce())
  expect(onStored).toHaveBeenCalledWith((await queuedIntents(db))[0].id)
  expect(await outcomes()).toEqual([])
  await answer('applied')
  await saving

  expect(onStored).toHaveBeenCalledOnce()
})

it('is not waiting once the server has applied it', async () => {
  online()
  const saving = save()
  await answer('applied')

  expect(await saving).toEqual({ waiting: false })
  await vi.waitFor(async () => expect(await outcomes()).toEqual([]))
})

it('answers a refusal in words, for its field, and leaves no notice behind', async () => {
  online()
  const saving = save()
  await answer('refused', 'routes_notFound', 'type')

  expect(await saving).toEqual({ refusal: { code: 'refused', field: 'type', message: m.routes_notFound() } })
  await vi.waitFor(async () => expect(await outcomes()).toEqual([]))
})

it('hands a refusal to the form without waiting for its notice to go', async () => {
  online()
  const execute = db.execute.bind(db)
  vi.spyOn(db, 'execute').mockImplementation((sql, args) =>
    sql.startsWith('delete from write_outcomes') ? new Promise(() => {}) : execute(sql, args),
  )
  const saving = save()
  await answer('refused', 'routes_notFound')

  expect(await saving).toMatchObject({ refusal: { message: m.routes_notFound() } })
})

it('keeps the notice of a refusal that comes after the form was left', async () => {
  online()
  const saving = save(() => false)
  await answer('refused', 'routes_notFound')

  expect(await saving).toMatchObject({ refusal: { message: m.routes_notFound() } })
  expect(await outcomes()).toEqual([{ status: 'refused' }])
})

it('stops waiting when no answer comes', async () => {
  online()

  expect(await save(undefined, 20)).toEqual({ waiting: true })
})

it('stops waiting once the network goes', async () => {
  online()
  // Longer than the test may take: it passes only when the wait ends early.
  const saving = save(undefined, 120_000)
  await vi.waitFor(() => expect(onStored).toHaveBeenCalledOnce())
  vi.restoreAllMocks()
  offline()
  // Not in the public type: it tells what a real change of the status tells.
  const observed = db as unknown as { iterateListeners: (tell: (listener: PowerSyncDBListener) => void) => void }
  observed.iterateListeners((listener) => listener.statusChanged?.(db.currentStatus))

  expect(await saving).toEqual({ waiting: true })
})

it('says who changed which field, when someone else came first', async () => {
  online()
  const conflicts = [{ at: '2026-05-01T10:00:00Z', by: 5, field: 'notes' }]
  const saving = save()
  await answer('refused', null, null, JSON.stringify(conflicts))

  expect(await saving).toMatchObject({ conflicts, refusal: { code: 'refused' } })
})
