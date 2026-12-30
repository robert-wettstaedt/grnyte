import { expect, it } from 'vitest'
import { readEditedArea } from '../../areas/form/device/editedArea'
import { saveArea } from '../../areas/form/device/saveArea'
import { readEditedBlock, valuesOf } from '../../blocks/form/device/editedBlock'
import { saveBlock } from '../../blocks/form/device/saveBlock'
import { replaced, spotAt, writeOf, type Edited } from '../edit/edited'
import { discarded } from './discarded'
import { ACCOUNT, offlineDevice, OPEN } from './refused.harness'
import { withRefused } from './withRefused'

const NORTH = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'
const ARCH = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'
const OLD = spotAt(50.5, 8.25, false)
const OWN = spotAt(50.6, 8.25, true)
const THEIRS = spotAt(50.7, 8.25, false)

const AREA = {
  read: withRefused(readEditedArea, {
    name: 'areas.update',
    restore: undefined,
    valuesOf: ({ description, name }): Edited => ({ description, name }),
    writeOf,
  }),
  save: saveArea,
}
const BLOCK = {
  read: withRefused(readEditedBlock, { name: 'blocks.update', restore: undefined, valuesOf, writeOf }),
  save: saveBlock,
}

const { device, notices, refuse, saveOpened } = offlineDevice(async (db) => {
  await db.execute(
    `insert into areas (id, nid, name, description, parent_fk, region_fk, type)
      values (?, 7, 'North', 'Park at the barrier', 3, 1, 'sector')`,
    [NORTH],
  )
  await db.execute(
    `insert into blocks (id, nid, name, description, area_fk, region_fk, geolocation_fk, "order")
      values (?, 7, 'The Arch', 'Bad landing', 7, 1, 4, 0)`,
    [ARCH],
  )
  await place(OLD, db)
})

/** The location of the block as the server has it. */
async function place({ estimated, lat, long }: typeof OLD, db = device.db) {
  await db.execute('delete from geolocations')
  await db.execute(
    `insert into geolocations (id, nid, lat, long, estimated, block_fk, region_fk) values (uuid(), 4, ?, ?, ?, 7, 1)`,
    [lat, long, estimated ? 1 : 0],
  )
  await db.execute('update blocks set geolocation_fk = 4, pending = null where nid = 7')
}

const values = async (kind: typeof AREA | typeof BLOCK) => {
  const row = (await kind.read(device.db, '7', false))!
  return 'areaFk' in row ? valuesOf(row) : { description: row.description, name: row.name }
}
async function edit(kind: typeof AREA | typeof BLOCK, change: Partial<Edited>) {
  const seed = await values(kind)
  const next = { ...seed, ...change }
  await kind.save(device.db, { account: ACCOUNT, id: '7', values: next, was: replaced(seed, next) }, OPEN)
}
const opened = async (kind: typeof AREA | typeof BLOCK) => (await kind.read(device.db, '7', false))!.refused
/** Opens the refused edit and saves it as the form does. Answers what is queued then. */
const saveAgain = async (kind: typeof AREA | typeof BLOCK, change?: Partial<Edited>) =>
  saveOpened(
    (await opened(kind))!,
    replaced,
    (edit, saving) => kind.save(device.db, { account: ACCOUNT, id: '7', ...edit }, saving),
    change,
  )

it('reads a row without a refused edit as it is', async () => {
  expect(await opened(AREA)).toBeUndefined()
  expect(await AREA.read(device.db, '8', false)).toBeNull()
})

it('opens an area with the name and the description of two refused edits, and sends both again', async () => {
  await edit(AREA, { name: 'North face' })
  await edit(AREA, { description: 'Park at the mill' })
  await refuse()

  expect(await opened(AREA)).toMatchObject({
    form: { values: { description: 'Park at the mill', name: 'North face' } },
    reason: { line: 'Nope.' },
  })

  expect(await saveAgain(AREA, { name: 'North wall' })).toMatchObject([
    {
      description: 'Park at the mill',
      name: 'North wall',
      was: { description: 'Park at the barrier', name: 'North' },
    },
  ])
  expect(await notices()).toEqual([])
})

it('shows both descriptions when the second of two refused edits was never compared, and replaces the one it shows', async () => {
  await edit(AREA, { name: 'North face' })
  await edit(AREA, { description: 'Park at the mill' })
  await refuse([{ at: null, by: 5, field: 'name' }])
  await device.db.execute(
    `update areas set name = 'Nordwand', description = 'Park at the church', pending = null where nid = 7`,
  )

  expect((await opened(AREA))!.form.choices).toMatchObject([
    { by: 5, field: 'name', mine: 'North face', theirs: 'Nordwand' },
    { by: null, field: 'description', mine: 'Park at the mill', theirs: 'Park at the church' },
  ])
  expect(await saveAgain(AREA)).toMatchObject([{ was: { description: 'Park at the church', name: 'Nordwand' } }])
})

it.each([
  ['moved', OWN, { estimated: 'true', lat: '50.6', long: '8.25' }],
  ['removed', null, {}],
])('opens a block whose location was %s, and sends that again', async (_what, pin, sent) => {
  await edit(BLOCK, { pin })
  await refuse()
  await place(OLD)

  expect((await opened(BLOCK))!.form.values).toEqual({ description: 'Bad landing', name: 'The Arch', pin })

  const [args] = await saveAgain(BLOCK)
  const { estimated, lat, long } = args
  expect({ estimated, lat, long }).toEqual({ estimated: undefined, lat: undefined, long: undefined, ...sent })
  expect(args.was).toEqual({ pin: OLD })
  expect(await notices()).toEqual([])
})

it('opens a block that got its first location', async () => {
  await device.db.execute('update blocks set geolocation_fk = null where nid = 7')
  await edit(BLOCK, { pin: OWN })
  await refuse()

  expect((await opened(BLOCK))!.form).toMatchObject({ seed: { pin: null }, values: { pin: OWN } })
  expect(await saveAgain(BLOCK)).toMatchObject([{ lat: '50.6', was: { pin: null } }])
})

it('sends a location again although the present one is not on the device', async () => {
  await edit(BLOCK, { pin: OWN })
  await refuse()
  await device.db.execute('update blocks set geolocation_fk = 5, pending = null where nid = 7')

  expect(await saveAgain(BLOCK)).toMatchObject([{ lat: '50.6', was: { pin: OLD } }])
  expect(await notices()).toEqual([])
})

it('replaces the location that somebody else set meanwhile, with a choice between both', async () => {
  await edit(BLOCK, { pin: OWN })
  await refuse([{ at: null, by: 5, field: 'pin' }])
  await place(THEIRS)

  expect((await opened(BLOCK))!.form.choices).toMatchObject([{ field: 'pin', mine: OWN, theirs: THEIRS }])
  expect(await saveAgain(BLOCK)).toMatchObject([{ lat: '50.6', was: { pin: THEIRS } }])
})

it('sends the old location again while the one somebody else set is not on the device', async () => {
  await edit(BLOCK, { pin: OWN })
  await refuse([{ at: null, by: 5, field: 'pin' }])
  await device.db.execute('update blocks set geolocation_fk = 5, pending = null where nid = 7')

  expect(await saveAgain(BLOCK, { pin: OLD })).toMatchObject([{ lat: '50.5', was: { pin: OLD } }])
})

it('leaves the edit alone once it is discarded, and one of another row', async () => {
  await edit(AREA, { name: 'North face' })
  await refuse()
  expect(await opened(BLOCK)).toBeUndefined()

  discarded.add((await opened(AREA))!.refusal.id)
  expect(await opened(AREA)).toBeUndefined()
})

it('opens an edit of a block that was made offline and has its number by now', async () => {
  await device.db.execute('update blocks set nid = -7 where nid = 7')
  const args = { description: 'Bad landing', id: ARCH, name: 'Arch', was: { name: 'The Arch' } }
  await device.db.execute(
    `insert into write_outcomes (id, name, args, status, created_at) values ('w1', 'blocks.update', ?, 'refused', 'z')`,
    [JSON.stringify({ areaId: '7', ...args })],
  )
  await device.db.execute('update blocks set nid = 7 where nid = -7')

  expect((await opened(BLOCK))!.form.values.name).toBe('Arch')
})
