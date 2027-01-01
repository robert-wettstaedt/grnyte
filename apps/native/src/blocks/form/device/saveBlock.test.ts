import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { replaced, spotAt, type Edited } from '../../../forms/edit/edited'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { readEditedBlock, valuesOf } from './editedBlock'
import { saveBlock } from './saveBlock'

const ARCH = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'
const SEED = { description: 'Bad landing', name: 'The Arch' }
const LOCATION = { estimated: 1, lat: 50.5, long: 8.25 }

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(
    `insert into blocks (id, nid, name, description, area_fk, region_fk, "order", geolocation_fk)
      values (?, 7, 'The Arch', 'Bad landing', 3, 1, 0, 4)`,
    [ARCH],
  )
  await db.execute(
    'insert into geolocations (id, nid, lat, long, estimated, block_fk, region_fk) values (uuid(), 4, ?, ?, ?, 7, 1)',
    [LOCATION.lat, LOCATION.long, LOCATION.estimated],
  )
  // fallow-ignore-next-line code-duplication -- as the area's: offline, so a save does not wait for the server
  vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
})

afterEach(async () => {
  vi.restoreAllMocks()
  await remove()
})

const save = (change: Partial<Edited>, { id = '7', seed = SEED }: { id?: string; seed?: Edited } = {}) => {
  const values = { ...seed, ...change }
  return saveBlock(
    db,
    { account: 'account', id, values, was: replaced(seed, values) },
    { isOpen: () => true, onStored: () => {} },
  )
}
const block = () => db.get('select name, description, geolocation_fk, pending from blocks')
const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))

it('shows the new name at once and queues only that field, without the location', async () => {
  expect(await save({ name: 'Arch' })).toEqual({ waiting: true })

  expect(await block()).toEqual({ description: 'Bad landing', geolocation_fk: 4, name: 'Arch', pending: 1 })
  expect(await db.getAll('select estimated, lat, long from geolocations')).toEqual([LOCATION])
  expect(await queued()).toEqual([
    {
      args: { areaId: '3', description: 'Bad landing', id: '7', name: 'Arch', was: { name: 'The Arch' } },
      name: 'blocks.update',
    },
  ])
})

it('leaves a block without a name when only its description changes', async () => {
  await db.execute('update blocks set name = null, description = null')
  await save({ description: 'Pads!' }, { seed: { description: '', name: '' } })

  expect(await block()).toMatchObject({ description: 'Pads!', name: null })
  expect((await queued())[0].args.was).toEqual({ description: '' })
})

it('takes the name and the description away', async () => {
  await save({ description: '', name: '' })

  expect(await block()).toMatchObject({ description: null, name: '' })
  expect(await queued()).toMatchObject([{ args: { description: '', name: '', was: SEED } }])
})

it('writes nothing when nothing changed', async () => {
  expect(await save({})).toEqual({ waiting: false })
  expect(await block()).toMatchObject({ pending: null })
  expect(await queued()).toEqual([])
})

it('names a block by its uuid until it is uploaded', async () => {
  await db.execute('update blocks set nid = -3')
  await save({ name: 'Arch' }, { id: ARCH })

  expect((await queued())[0].args).toMatchObject({ id: ARCH })
})

it('says that the block is gone, and queues nothing', async () => {
  await db.execute('delete from blocks')

  expect(await save({ name: 'Arch' })).toEqual({ refusal: { code: 'blocks_notFound' } })
  expect(await queued()).toEqual([])
})

const HERE = { estimated: true, lat: 50.5, long: 8.25 }
const located = { seed: { ...SEED, pin: HERE } }
const spots = () => db.getAll('select estimated, lat, long from geolocations')

it.each([
  ['moved', { estimated: true, lat: 50.6, long: 8.3 }, { estimated: 'true', lat: '50.6', long: '8.3' }],
  ['no longer a rough guess', { ...HERE, estimated: false }, { lat: '50.5', long: '8.25' }],
])('writes a location that is %s, on the device at once', async (_, pin, args) => {
  expect(await save({ pin }, located)).toEqual({ waiting: true })

  expect(await spots()).toEqual([{ ...pin, estimated: Number(pin.estimated) }])
  expect((await queued())[0].args).toEqual({ ...SEED, ...args, areaId: '3', id: '7', was: { pin: HERE } })
})

it('sets a first location', async () => {
  await db.execute('update blocks set geolocation_fk = null')
  await db.execute('delete from geolocations')
  await save({ pin: { ...HERE, estimated: false } }, { seed: { ...SEED, pin: null } })

  expect(await spots()).toEqual([{ estimated: 0, lat: 50.5, long: 8.25 }])
  expect((await queued())[0].args.was).toEqual({ pin: null })
})

it('removes the location by naming no coordinates', async () => {
  await save({ pin: null }, located)

  expect(await spots()).toEqual([])
  expect(await block()).toMatchObject({ geolocation_fk: null })
  expect((await queued())[0].args).toEqual({ ...SEED, areaId: '3', id: '7', was: { pin: HERE } })
})

it('sends no location beside a new name when it did not change, or is not known', async () => {
  await save({ name: 'Arch' }, located)
  await save({ name: 'Bow' }, { seed: { ...SEED, name: 'Arch', pin: undefined } })

  expect(await spots()).toEqual([LOCATION])
  for (const { args } of await queued()) expect(Object.keys(args)).not.toContain('lat')
})

// Each second save has to replace what the server stored after the first one, or it is refused as a conflict.
it.each<[change: Partial<Edited>, next: Partial<Edited>, was: object]>([
  [{ name: ' Arch ' }, { name: 'Roof' }, { name: 'Arch' }],
  [{ description: '' }, { description: 'Pads!' }, { description: '' }],
  [
    { pin: spotAt(50.123456789, 8.5, false) },
    { pin: null },
    { pin: { estimated: false, lat: 50.123456789, long: 8.5 } },
  ],
  [{ pin: null }, { pin: spotAt(50, 8, true) }, { pin: null }],
])('replaces what was stored when a field is saved twice: %j', async (change, next, was) => {
  await save(change, { seed: { ...SEED, pin: spotAt(50.5, 8.25, true) } })
  await save(next, { seed: valuesOf((await readEditedBlock(db, '7', false))!) })

  expect((await queued())[1].args.was).toEqual(was)
})
