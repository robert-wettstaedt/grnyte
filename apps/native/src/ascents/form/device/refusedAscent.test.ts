import { createUploader, enqueue, queuedIntents, type Conflict, type Sender } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { SavingForm } from '../../../forms/actions/saveQueued'
import { keptRefusal, saveAgain } from '../../../forms/refused/keptRefusal'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { addAscent, ASCENT } from './ascent.harness'
import { readEditedAscent, type AscentEdit } from './editedAscent'
import { logAscent } from './logAscent'
import { refusedAscent, refusedEdit } from './refusedAscent'
import { replaced, saveAscent } from './saveAscent'

const UUID = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const account = 'account'
const NEW: AscentEdit = {
  dateTime: '2026-05-01',
  gradeFk: 12,
  humidity: 45,
  notes: 'Toe',
  rating: 2,
  temperature: 0,
  type: 'flash',
}
const OPEN: SavingForm = { isOpen: () => true, onStored: () => {} }
const CLOSED: SavingForm = { ...OPEN, isOpen: () => false }

let db: PowerSyncDatabase
let remove: () => Promise<void>
let connected: boolean

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await addAscent(db)
  connected = false
  vi.spyOn(db, 'connected', 'get').mockImplementation(() => connected)
  // fallow-ignore-next-line code-duplication -- as the area's: offline, so a save does not wait for the server
  vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
})

afterEach(async () => {
  vi.restoreAllMocks()
  await remove()
})

/** Sends what is queued. The server refuses it, or applies it. */
const upload = (ok: boolean, conflicts?: Conflict[]) => {
  const send: Sender = async () => ({ json: { conflicts, message: 'nope' }, ok, status: ok ? 200 : 400 })
  return createUploader({ entries: nativeQueueable, send })(db)
}
/** The server's copy of the ascent, which replaces the row. */
const sync = (values = '') =>
  db.execute(`update ascents set pending = null, grade_fk = 11, notes = 'Left heel'${values} where nid = 9`)
const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))
const kept = () => db.getAll<{ id: string; name: string }>('select id, name from write_outcomes order by created_at')
const refusalOf = async (name: string) => (await keptRefusal(db, (await kept())[0].id, name))!

const edit = async (change: Partial<AscentEdit>) => {
  const { values: seed } = (await readEditedAscent(db, ASCENT, false))!
  const values = { ...seed, ...change }
  await saveAscent(db, { account, id: ASCENT, values, was: replaced(seed, values) }, OPEN)
}
/** Opens the refused edit and saves it as the form does. */
async function saveEditAgain(change: Partial<AscentEdit> = {}, form = OPEN) {
  const refusal = await refusalOf('ascents.update')
  const { seed, values: opened } = refusedEdit((await readEditedAscent(db, ASCENT, false))!, refusal)
  const values = { ...opened, ...change }
  const was = replaced(seed, values)
  return saveAgain(
    db,
    { account, refusal },
    (saving) => saveAscent(db, { account, id: ASCENT, values, was }, saving),
    form,
  )
}

const log = (values: Parameters<typeof logAscent>[1]['values'], form: SavingForm) =>
  logAscent(db, { account, routeId: '7', uuid: UUID, values }, form)
/** With a connection a save waits for the answer, which refuses it. */
async function refusedWhileSaving<T>(save: Promise<T>) {
  await vi.waitFor(async () => expect(await queuedIntents(db)).toHaveLength(1))
  await upload(false)
  return save
}
/** A refused new ascent with an edit that waits on it. */
async function refuseNew() {
  await log(NEW, OPEN)
  const args = { dateTime: '2026-05-01', id: UUID, notes: 'Heel', routeId: '7', type: 'flash', was: { notes: 'Toe' } }
  await enqueue(db, 'ascents.update', nativeQueueable['ascents.update'], args as never, account)
  await upload(false)
  return refusalOf('ascents.create')
}
async function saveNewAgain(form: SavingForm) {
  const refusal = await refusalOf('ascents.create')
  const { uuid, values } = refusedAscent(refusal)
  const again = { account, routeId: '7', uuid, values }
  return saveAgain(db, { account, refusal }, (saving) => logAscent(db, again, saving), form)
}

it('makes one ascent of a refused one that is saved again, and queues the edit that waited behind it', async () => {
  const refusal = await refuseNew()
  expect(refusal.dependents).toBe(1)
  expect(refusedAscent(refusal)).toEqual({
    uuid: UUID,
    values: NEW,
  })

  expect(await saveNewAgain(OPEN)).toEqual({ waiting: true })

  expect(await db.getAll('select id, notes from ascents where id = ?', [UUID])).toEqual([{ id: UUID, notes: 'Heel' }])
  expect(await queued()).toMatchObject([
    { args: { uuid: UUID }, name: 'ascents.create' },
    { args: { id: UUID, notes: 'Heel' }, name: 'ascents.update' },
  ])
  expect(await kept()).toEqual([])
})

it('reads what was left empty as empty', () => {
  const args = JSON.stringify({ dateTime: '2026-05-01', routeId: '7', type: 'flash', uuid: UUID })
  expect(refusedAscent({ args }).values).toStrictEqual({
    dateTime: '2026-05-01',
    gradeFk: null,
    humidity: null,
    notes: '',
    rating: null,
    temperature: null,
    type: 'flash',
  })
})

it('keeps the notice and what waits on it while the open form shows a new refusal', async () => {
  const { id } = await refuseNew()
  connected = true

  expect(await refusedWhileSaving(saveNewAgain(OPEN))).toMatchObject({ refusal: { code: 'refused' } })

  await vi.waitFor(async () => expect(await kept()).toHaveLength(2))
  expect(await refusalOf('ascents.create')).toMatchObject({ dependents: 1, id })
})

it('moves what waited under the refusal that came after the form closed', async () => {
  const { id } = await refuseNew()
  connected = true

  await refusedWhileSaving(saveNewAgain(CLOSED))

  expect(await kept()).toHaveLength(2)
  const [{ id: next }] = await db.getAll<{ id: string }>(`select id from write_outcomes where name = 'ascents.create'`)
  expect(next).not.toBe(id)
  expect(await keptRefusal(db, next, 'ascents.create')).toMatchObject({ dependents: 1 })
  expect(await queued()).toEqual([])
})

it('keeps the notice when nothing could be queued because the route is gone', async () => {
  await refuseNew()
  await db.execute('delete from routes')

  expect(await saveNewAgain(CLOSED)).toEqual({ refusal: { code: 'routes_notFound' } })
  expect(await kept()).toHaveLength(2)
})

it('finds no refusal of another kind of write, nor one that is gone', async () => {
  const { id } = await refuseNew()

  expect(await keptRefusal(db, id, 'ascents.update')).toBeUndefined()
  expect(await keptRefusal(db, 'gone', 'ascents.create')).toBeUndefined()
})

it('opens several refused edits as one, and sends only what differs from the ascent on the device', async () => {
  await edit({ gradeFk: 12, humidity: null, rating: null, temperature: -4 })
  await edit({ gradeFk: 13, notes: 'Toe' })
  const conflict = { at: null, by: 5, field: 'gradeFk' }
  await upload(false, [conflict])
  // Meanwhile the other person changed the grade, and the notes to the same words.
  await sync(`, grade_fk = 10, humidity = 60, notes = 'Toe', rating = 3, temperature = 14`)

  const refusal = await refusalOf('ascents.update')
  const opened = refusedEdit((await readEditedAscent(db, ASCENT, false))!, refusal)
  expect(opened.values).toMatchObject({ gradeFk: 13, humidity: null, notes: 'Toe', rating: null, temperature: -4 })
  expect(opened.choices).toMatchObject([{ field: 'gradeFk', mine: 13, theirs: 10 }])

  await saveEditAgain()

  expect((await queued()).map(({ args }) => args.was)).toEqual([
    { gradeFk: 10, humidity: 60, rating: 3, temperature: 14 },
  ])
  expect(await kept()).toEqual([])
})

it('sends a refused edit again although the row still shows it, also below a newer edit', async () => {
  await edit({ gradeFk: 12 })
  await upload(false)
  await edit({ notes: 'Newer' })

  await saveEditAgain()

  expect((await queued()).map(({ args }) => args.was)).toEqual([{ notes: 'Left heel' }, { gradeFk: 11 }])
  expect(await kept()).toEqual([])
})

it('drops the notice when the device has the refused values by now', async () => {
  await edit({ gradeFk: 12 })
  await upload(false)
  await sync(', grade_fk = 12')

  expect(await saveEditAgain()).toEqual({ waiting: false })
  expect(await queued()).toEqual([])
  expect(await kept()).toEqual([])
})

it('leaves one notice of an edit that is refused again after its form closed', async () => {
  await edit({ gradeFk: 12 })
  await upload(false)
  await sync()
  connected = true

  await refusedWhileSaving(saveEditAgain({ gradeFk: 13 }, CLOSED))

  expect(await kept()).toHaveLength(1)
  expect(JSON.parse((await refusalOf('ascents.update')).args)).toMatchObject({ gradeFk: '13' })
})

it('keeps the notice when the form closes right after it was shown the new refusal', async () => {
  const { id } = await refuseNew()
  connected = true
  const isOpen = vi.fn(() => false).mockReturnValueOnce(true)

  await refusedWhileSaving(saveNewAgain({ ...OPEN, isOpen }))

  expect(await refusalOf('ascents.create')).toMatchObject({ dependents: 1, id })
})

it('leaves an edit that was refused under the same notice while the form was open', async () => {
  await edit({ gradeFk: 12 })
  await upload(false)
  const opened = await refusalOf('ascents.update')
  await db.execute(
    `insert into write_outcomes (id, name, args, status, cause, created_at) values ('late', ?, ?, 'refused', ?, 'z')`,
    [opened.name, JSON.stringify({ id: '9', notes: 'Toe', was: { notes: 'Left heel' } }), opened.id],
  )

  await saveAgain(db, { account, refusal: opened }, async () => ({ waiting: true }), OPEN)

  expect(await keptRefusal(db, 'late', 'ascents.update')).toMatchObject({ id: 'late' })
  expect(await kept()).toHaveLength(1)
})
