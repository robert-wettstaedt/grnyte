import { createUploader, type Sender } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { discarded } from '../../../forms/refused/discarded'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { deleteAscent } from '../../deleteAscent'
import { addAscent, ASCENT } from './ascent.harness'
import { readEditedAscent, type AscentEdit } from './editedAscent'
import { logAscent } from './logAscent'
import { readAscentEdit, readNewAscent } from './opened'
import { replaced, saveAscent } from './saveAscent'

const UUID = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const account = 'account'
const form = { isOpen: () => true, onStored: () => {} }

let db: PowerSyncDatabase
let remove: () => Promise<void>
const seen = new Set<string>()

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await addAscent(db)
  vi.spyOn(db, 'connected', 'get').mockReturnValue(false)
  vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
})

afterEach(async () => {
  vi.restoreAllMocks()
  discarded.clear()
  await remove()
})

/** Has the server refuse what is queued, and answers the refusal's id. */
async function refuse(field?: string) {
  const send: Sender = async () => ({ json: { field, message: 'Nope.' }, ok: false, status: 400 })
  await createUploader({ entries: nativeQueueable, send })(db)
  const kept = await db.getAll<{ id: string }>('select id from write_outcomes')
  const { id } = kept.find((refusal) => !seen.has(refusal.id))!
  seen.add(id)
  return id
}
const values: AscentEdit = {
  dateTime: '2026-05-01',
  gradeFk: 12,
  humidity: 60,
  notes: 'Toe',
  rating: 2,
  temperature: -4,
  type: 'flash',
}
const log = () => logAscent(db, { account, routeId: '7', uuid: UUID, values }, form)
async function edit(key: string, change: Partial<AscentEdit>) {
  const { values: seed } = (await readEditedAscent(db, key, false))!
  const changed = { ...seed, ...change }
  await saveAscent(db, { account, id: key, values: changed, was: replaced(seed, changed) }, form)
}

it('opens a new ascent with the route alone', async () => {
  await log()
  await refuse()

  const opened = await readNewAscent(undefined)(db, '7')

  expect(opened?.route.name).toBe('Karma')
  expect(opened?.refused).toBeUndefined()
  expect((await readNewAscent('unknown')(db, '7'))?.refused).toBeUndefined()
})

it('opens a refused new ascent with its values, its uuid and why', async () => {
  await log()
  const id = await refuse('notes')

  expect((await readNewAscent(id)(db, '7'))?.refused).toMatchObject({
    reason: { at: { field: 'notes', message: 'Nope.' } },
    refusal: { id },
    uuid: UUID,
    values,
  })
})

it.each(['temperature', 'humidity'])('shows a refused %s at its field', async (field) => {
  await log()
  const id = await refuse(field)

  expect((await readNewAscent(id)(db, '7'))?.refused?.reason).toMatchObject({ at: { field, message: 'Nope.' } })
})

it('opens no refused new ascent that was discarded', async () => {
  await log()
  const id = await refuse()
  discarded.add(id)

  expect((await readNewAscent(id)(db, '7'))?.refused).toBeUndefined()
})

it('answers null without the route or the ascent', async () => {
  expect(await readNewAscent('w1')(db, '8')).toBeNull()
  expect(await readAscentEdit('w1')(db, '8', true)).toBeNull()
})

it('opens an ascent with its refused edit, named or not', async () => {
  await edit(ASCENT, { notes: 'Toe' })
  const id = await refuse()

  for (const restore of [id, undefined, 'unknown']) {
    const opened = await readAscentEdit(restore)(db, '9', false)
    expect(opened?.route?.name).toBe('Karma')
    expect(opened?.refused).toMatchObject({
      form: { seed: { notes: 'Left heel' }, values: { gradeFk: 11, notes: 'Toe' } },
      reason: { line: 'Nope.' },
      refusal: { id },
    })
  }
})

it('opens a refused edit after its route is gone', async () => {
  await edit(ASCENT, { notes: 'Toe' })
  const id = await refuse()
  await db.execute('delete from routes')

  const opened = await readAscentEdit(id)(db, '9', false)
  expect(opened?.route).toBeNull()
  expect(opened?.refused).toMatchObject({ form: { values: { notes: 'Toe' } }, refusal: { id } })
})

it('opens a refused edit made before its ascent was uploaded', async () => {
  await db.execute('update ascents set nid = -1')
  await edit(ASCENT, { notes: 'Toe' })
  await db.execute('update ascents set nid = 9')
  const id = await refuse()

  expect((await readAscentEdit(undefined)(db, '9', false))?.refused?.refusal.id).toBe(id)
})

it('opens no refused delete of the ascent', async () => {
  await deleteAscent(db, { account, uuid: ASCENT })
  const id = await refuse()
  // As the next sync brings it back.
  await db.execute(
    `insert into ascents (id, uuid, nid, created_by, date_time, region_fk, route_fk, type)
    values (?1, ?1, 9, 4, '2026-04-12', 1, 7, 'redpoint')`,
    [ASCENT],
  )

  const opened = await readAscentEdit(id)(db, '9', false)
  expect(opened?.nid).toBe(9)
  expect(opened?.refused).toBeUndefined()
})

it('opens an ascent alone when another one’s edit was refused', async () => {
  await db.execute(`insert into ascents (id, uuid, nid, created_by, date_time, region_fk, route_fk, type)
    values ('other', 'other', 10, 4, '2026-04-13', 1, 7, 'repeat')`)
  await edit(ASCENT, { notes: 'Toe' })
  const id = await refuse()

  expect((await readAscentEdit(undefined)(db, '10', false))?.refused).toBeUndefined()
  expect((await readAscentEdit(id)(db, '10', false))?.refused).toBeUndefined()
})

it('opens no refusal of another kind', async () => {
  await log()
  const added = await refuse()
  const opened = await readAscentEdit(added)(db, UUID, false)
  expect(opened?.route?.name).toBe('Karma')
  expect(opened?.refused).toBeUndefined()

  await edit(ASCENT, { notes: 'Toe' })
  expect((await readNewAscent(await refuse())(db, '7'))?.refused).toBeUndefined()
})

it('finds the named one of two refused edits, and none that was discarded until its Undo', async () => {
  await edit(ASCENT, { notes: 'Toe' })
  const first = await refuse()
  await edit(ASCENT, { rating: 1 })
  const second = await refuse()
  const opens = async (restore?: string) => (await readAscentEdit(restore)(db, '9', false))?.refused?.refusal.id

  expect(await opens(second)).toBe(second)
  expect(await opens()).toBe(first)

  discarded.add(first)
  expect(await opens()).toBe(second)
  discarded.add(second)
  expect(await opens()).toBeUndefined()
  discarded.remove(first)
  expect(await opens()).toBe(first)
})

it('waits for the server’s copy of an ascent before it opens its refused edit', async () => {
  await edit(ASCENT, { notes: 'Toe' })
  const id = await refuse()

  expect(await readAscentEdit(id)(db, '9', true)).toBeUndefined()
})
