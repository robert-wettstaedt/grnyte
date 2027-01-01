import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { addAscent, ASCENT } from './ascent.harness'
import { readEditedAscent, type AscentEdit } from './editedAscent'
import { replaced, saveAscent } from './saveAscent'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await addAscent(db)
  // fallow-ignore-next-line code-duplication -- as the route's: offline, so a save does not wait for the server
  vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
})

afterEach(async () => {
  vi.restoreAllMocks()
  await remove()
})

const form = { isOpen: () => true, onStored: () => {} }
const read = async () => (await readEditedAscent(db, ASCENT, false))!.values

/** Saves `change` as a form does that opened on `seed`, by default the ascent as it is now. */
async function save(change: Partial<AscentEdit>, seed?: AscentEdit) {
  seed ??= await read()
  const values = { ...seed, ...change }
  return saveAscent(db, { account: 'account', id: ASCENT, values, was: replaced(seed, values) }, form)
}
const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))

it('shows a change at once and queues only that field as changed', async () => {
  expect(await save({ gradeFk: 12 })).toEqual({ waiting: true })

  expect(await read()).toEqual({
    dateTime: '2026-04-12',
    gradeFk: 12,
    humidity: 60,
    notes: 'Left heel',
    rating: 3,
    temperature: 14,
    type: 'redpoint',
  })
  expect(await queued()).toEqual([
    {
      args: { dateTime: '2026-04-12', gradeFk: '12', id: '9', routeId: '7', type: 'redpoint', was: { gradeFk: 11 } },
      name: 'ascents.update',
    },
  ])
})

it('changes every field', async () => {
  const values = {
    dateTime: '2026-04-11',
    gradeFk: 10,
    humidity: 0,
    notes: 'Toe',
    rating: 1,
    temperature: -4,
    type: 'repeat',
  } as const
  await save(values)

  expect(await read()).toEqual(values)
  expect((await queued())[0].args.was).toEqual({
    dateTime: '2026-04-12',
    gradeFk: 11,
    humidity: 60,
    notes: 'Left heel',
    rating: 3,
    temperature: 14,
    type: 'redpoint',
  })
})

it('takes the optional values away', async () => {
  await save({ gradeFk: null, humidity: null, notes: ' ', rating: null, temperature: null })

  expect(await db.get('select grade_fk, humidity, notes, rating, temperature from ascents')).toEqual({
    grade_fk: null,
    humidity: null,
    notes: null,
    rating: null,
    temperature: null,
  })
  expect((await queued())[0].args.was).toEqual({
    gradeFk: 11,
    humidity: 60,
    notes: 'Left heel',
    rating: 3,
    temperature: 14,
  })
})

it('names a value that was not there as replaced too', async () => {
  await db.execute('update ascents set grade_fk = null')
  await save({ gradeFk: 12 })

  expect((await queued())[0].args.was).toEqual({ gradeFk: null })
})

it('sends a field that is named as replaced although it reads the same, as after a refused save', async () => {
  await saveAscent(db, { account: 'account', id: '9', values: await read(), was: { gradeFk: 10 } }, form)

  expect((await queued())[0].args).toMatchObject({ gradeFk: '11', was: { gradeFk: 10 } })
})

it('neither changes nor sends a stored rating and temperature the server would not take when the notes change', async () => {
  await db.execute('update ascents set rating = 0, temperature = 55')
  await save({ notes: 'Toe' })

  expect(await db.get('select humidity, notes, rating, temperature from ascents')).toEqual({
    humidity: 60,
    notes: 'Toe',
    rating: 0,
    temperature: 55,
  })
  const { args } = (await queued())[0]
  expect(args).not.toHaveProperty('rating')
  expect(args).not.toHaveProperty('temperature')
})

it('writes nothing when nothing changed', async () => {
  expect(await save({ notes: 'Left heel\n' })).toEqual({ waiting: false })
  expect(await db.get('select pending from ascents')).toEqual({ pending: null })
  expect(await queued()).toEqual([])
})

it('names an ascent by its uuid until it is uploaded, on a route made on the device too', async () => {
  await db.execute('update ascents set nid = -3, route_fk = -5')
  await save({ gradeFk: 12 })

  expect(await read()).toMatchObject({ gradeFk: 12 })
  expect((await queued())[0].args).toMatchObject({ id: ASCENT })
})

it('says that the ascent is gone, and queues nothing', async () => {
  const seed = await read()
  await db.execute('delete from ascents')

  expect(await save({ gradeFk: 12 }, seed)).toEqual({ refusal: { code: 'ascents_notFound' } })
  expect(await queued()).toEqual([])
})

// Each second save has to replace what the server stored after the first one, or it is refused as a conflict.
it.each<[change: Partial<AscentEdit>, next: Partial<AscentEdit>, was: object]>([
  [{ dateTime: '2026-04-11' }, { dateTime: '2026-04-10' }, { dateTime: '2026-04-11' }],
  [{ type: 'flash' }, { type: 'attempt' }, { type: 'flash' }],
  [{ notes: ' Toe ' }, { notes: 'Heel' }, { notes: 'Toe' }],
  [{ notes: '' }, { notes: 'Heel' }, { notes: '' }],
  [{ gradeFk: null }, { gradeFk: 12 }, { gradeFk: null }],
  [{ rating: 1 }, { rating: null }, { rating: 1 }],
  [{ humidity: 0 }, { humidity: 5 }, { humidity: 0 }],
  [{ temperature: -4 }, { temperature: null }, { temperature: -4 }],
])('replaces what was stored when a field is saved twice: %j', async (change, next, was) => {
  await save(change)
  await save(next)

  expect((await queued())[1].args.was).toEqual(was)
})
