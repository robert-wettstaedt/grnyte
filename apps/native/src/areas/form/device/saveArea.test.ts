import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { replaced, type Edited } from '../../../forms/edit/edited'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { readEditedArea } from './editedArea'
import { saveArea } from './saveArea'

const NORTH = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const SEED = { description: 'Park at the barrier', name: 'North' }

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(
    `insert into areas (id, nid, name, description, parent_fk, region_fk, type)
      values (?, 7, 'North', 'Park at the barrier', 3, 1, 'sector')`,
    [NORTH],
  )
  // Offline: a save then does not wait for the server.
  vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
})

afterEach(async () => {
  vi.restoreAllMocks()
  await remove()
})

const save = (change: Partial<Edited>, id = '7', was = replaced(SEED, { ...SEED, ...change })) =>
  saveArea(
    db,
    { account: 'account', id, values: { ...SEED, ...change }, was },
    { isOpen: () => true, onStored: () => {} },
  )
const area = () => db.get('select name, description, pending from areas')
const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))

it('shows the new name at once and queues only that field for the server', async () => {
  expect(await save({ name: ' North face ' })).toEqual({ waiting: true })

  expect(await area()).toEqual({ description: 'Park at the barrier', name: 'North face', pending: 1 })
  expect(await queued()).toEqual([
    {
      args: {
        description: 'Park at the barrier',
        id: '7',
        name: ' North face ',
        parentFk: '3',
        regionFk: '1',
        was: { name: 'North' },
      },
      name: 'areas.update',
    },
  ])
})

it('removes the description', async () => {
  await save({ description: '' })

  expect(await area()).toMatchObject({ description: null, name: 'North' })
  expect(await queued()).toMatchObject([{ args: { description: '', was: { description: 'Park at the barrier' } } }])
})

it('refuses a name of two characters at its field and queues nothing', async () => {
  expect(await save({ name: ' No ' })).toEqual({
    refusal: { code: 'form_charsMin', field: 'name', params: { count: 3 } },
  })
  expect(await queued()).toEqual([])
})

it('writes nothing when nothing changed', async () => {
  expect(await save({})).toEqual({ waiting: false })
  expect(await area()).toMatchObject({ pending: null })
  expect(await queued()).toEqual([])
})

it('sends a field that reads as before when the server has to be asked about it', async () => {
  expect(await save({}, '7', { name: 'North' })).toEqual({ waiting: true })
  expect(await queued()).toMatchObject([{ args: { name: 'North', was: { name: 'North' } } }])
})

it('names an area by its uuid until it is uploaded', async () => {
  await db.execute('update areas set nid = -3, parent_fk = null')
  await save({ name: 'South' }, NORTH)

  expect(await area()).toMatchObject({ name: 'South' })
  expect((await queued())[0].args).toMatchObject({ id: NORTH })
})

it('names it by its number once it was uploaded while the form was open', async () => {
  await save({ name: 'South' }, NORTH)

  expect((await queued())[0].args).toMatchObject({ id: '7' })
})

it('says that the area is gone, and queues nothing', async () => {
  await db.execute('delete from areas')

  expect(await save({ name: 'South' })).toEqual({ refusal: { code: 'areas_notFound' } })
  expect(await queued()).toEqual([])
})

// Each second save has to replace what the server stored after the first one, or it is refused as a conflict.
it.each<[change: Partial<Edited>, next: Partial<Edited>, was: object]>([
  [{ name: ' North face ' }, { name: 'South' }, { name: 'North face' }],
  [{ description: '' }, { description: 'By bike' }, { description: '' }],
])('replaces what was stored when a field is saved twice: %j', async (change, next, was) => {
  await save(change)
  const { description, name } = (await readEditedArea(db, '7', false))!
  const seed = { description, name }
  await save(next, '7', replaced(seed, { ...seed, ...next }))

  expect((await queued())[1].args.was).toEqual(was)
})
