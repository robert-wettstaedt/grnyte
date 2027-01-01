import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { readEditedRoute } from './editedRoute'
import { addKarma, KARMA } from './karma.harness'
import { saveRoute } from './saveRoute'
import { replaced, type RouteValues } from './values'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await addKarma(db)
  // fallow-ignore-next-line code-duplication -- as the block's: offline, so a save does not wait for the server
  vi.spyOn(db.currentStatus, 'downloadError', 'get').mockReturnValue(new Error('offline'))
})

afterEach(async () => {
  vi.restoreAllMocks()
  await remove()
})

const read = async () => (await readEditedRoute(db, KARMA, false))!.values

/** Saves `change` as a form does that opened on `seed`, or on the route as it is now. */
const save = async (change: Partial<RouteValues>, { id = '7', seed }: { id?: string; seed?: RouteValues } = {}) => {
  const opened = seed ?? (await read())
  const values = { ...opened, ...change }
  return saveRoute(
    db,
    { account: 'account', id, values, was: replaced(opened, values) },
    { isOpen: () => true, onStored: () => {} },
  )
}
const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))

it('shows the new grade at once and queues only that field as changed', async () => {
  expect(await save({ gradeFk: 12 })).toEqual({ waiting: true })

  expect(await read()).toMatchObject({ gradeFk: 12, name: 'Karma', tags: ['SD', 'high'] })
  expect(await queued()).toMatchObject([{ args: { blockId: '4', gradeFk: '12', id: '7' }, name: 'routes.update' }])
  expect((await queued())[0].args.was).toEqual({ gradeFk: '11' })
})

it('sends only the fields it replaces, both versions as texts', async () => {
  const values = await read()
  // As after a refused save: named as replaced by the version that the form was told of, although it reads the same.
  await saveRoute(
    db,
    { account: 'account', id: '7', values, was: { firstAscentYear: null, gradeFk: 10 } },
    { isOpen: () => true, onStored: () => {} },
  )

  expect((await queued())[0].args).toEqual({
    blockId: '4',
    firstAscentYear: '2019',
    gradeFk: '11',
    id: '7',
    was: { firstAscentYear: '', gradeFk: '10' },
  })
})

it('takes every value away', async () => {
  const nothing = {
    description: '',
    firstAscensionists: [],
    firstAscentYear: null,
    gradeFk: null,
    name: '',
    rating: null,
    tags: [],
  }
  await save(nothing)

  expect(await read()).toEqual(nothing)
  expect((await queued())[0].args.was).toEqual({
    description: 'Sit start',
    firstAscensionists: [
      { name: 'Ada', userFk: '5' },
      { name: 'Bea', userFk: '' },
    ],
    firstAscentYear: '2019',
    gradeFk: '11',
    name: 'Karma',
    rating: '3',
    tags: ['SD', 'high'],
  })
})

it('names a value that was not there as replaced too', async () => {
  await db.execute('update routes set first_ascent_year = null')
  await save({ firstAscentYear: 1994 })

  expect(await read()).toMatchObject({ firstAscentYear: 1994 })
  expect((await queued())[0].args.was).toEqual({ firstAscentYear: '' })
})

it('leaves a route without a name when only its description changes', async () => {
  await db.execute('update routes set name = null')
  await save({ description: 'Pads!' })

  expect(await db.get('select description, name from routes')).toEqual({ description: 'Pads!', name: null })
})

it('writes nothing when nothing changed, or a list only its order', async () => {
  expect(await save({})).toEqual({ waiting: false })
  expect(await save({ tags: ['high', 'SD'] })).toEqual({ waiting: false })
  expect(await db.get('select pending from routes')).toEqual({ pending: null })
  expect(await queued()).toEqual([])
})

it('keeps a tag and a first ascensionist that arrived after the form opened', async () => {
  const seed = await read()
  await db.execute(`insert into routes_to_tags (id, route_fk, tag_fk, region_fk) values (uuid(), 7, 'project', 1)`)
  await db.execute(`insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk, region_fk)
    values (uuid(), 3, 7, 3, 1)`)
  await save(
    { firstAscensionists: [...seed.firstAscensionists, { name: 'Dan', userFk: null }], tags: ['SD', 'defined'] },
    { seed },
  )

  const { firstAscensionists, tags } = await read()
  expect(tags).toEqual(['SD', 'defined', 'project'])
  expect(firstAscensionists.map(({ name }) => name).sort()).toEqual(['Ada', 'Bea', 'Cem', 'Dan'])
})

it('names a stored rating of 0 as replaced, and leaves it when another field changes', async () => {
  await db.execute('update routes set rating = 0')
  await save({ gradeFk: 12 })
  expect(await db.get('select rating from routes')).toEqual({ rating: 0 })
  await save({ rating: 2 })

  expect((await queued()).map(({ args }) => args.was)).toEqual([{ gradeFk: '11' }, { rating: '0' }])
  expect(await db.get('select rating from routes')).toEqual({ rating: 2 })
})

it('leaves a stored year that the server would not take when another field changes', async () => {
  await db.execute('update routes set first_ascent_year = 1890')
  await save({ gradeFk: 12 })

  expect(await db.get('select first_ascent_year, grade_fk from routes')).toEqual({
    first_ascent_year: 1890,
    grade_fk: 12,
  })
})

it.each([98, 1899, new Date().getFullYear() + 1])(
  'refuses the year %i at its field, and queues nothing',
  async (year) => {
    expect(await save({ firstAscentYear: year })).toMatchObject({
      refusal: { code: 'routes_form_faYearRange', field: 'firstAscentYear' },
    })
    expect(await queued()).toEqual([])
  },
)

it('names a route by its uuid until it is uploaded', async () => {
  await db.execute('update routes set nid = -3')
  await save({ gradeFk: 12 }, { id: KARMA })

  expect((await queued())[0].args).toMatchObject({ id: KARMA })
})

it('says that the route is gone, and queues nothing', async () => {
  const seed = await read()
  await db.execute('delete from routes')

  expect(await save({ gradeFk: 12 }, { seed })).toEqual({ refusal: { code: 'routes_notFound' } })
  expect(await queued()).toEqual([])
})

// Each second save has to replace what the server stored after the first one, or it is refused as a conflict.
it.each<[change: Partial<RouteValues>, next: Partial<RouteValues>, was: object]>([
  [{ name: ' Karma sit ' }, { name: 'Karma stand' }, { name: 'Karma sit' }],
  [{ name: '' }, { name: 'Karma stand' }, { name: '' }],
  [{ description: '' }, { description: 'Stand start' }, { description: '' }],
  [{ gradeFk: null }, { gradeFk: 12 }, { gradeFk: '' }],
  [{ rating: 1 }, { rating: 2 }, { rating: '1' }],
  [{ firstAscentYear: 2020 }, { firstAscentYear: null }, { firstAscentYear: '2020' }],
  [{ tags: ['SD', 'crimpy'] }, { tags: ['SD'] }, { tags: ['SD', 'crimpy'] }],
  // User 5 is a first ascensionist here under another name.
  [
    { firstAscensionists: [{ name: 'Ada L.', userFk: 5 }] },
    { firstAscensionists: [] },
    { firstAscensionists: [{ name: 'Ada', userFk: '5' }] },
  ],
])('replaces what was stored when a field is saved twice: %j', async (change, next, was) => {
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('5', 5, 'account')`)
  await save(change)
  await save(next)

  expect((await queued())[1].args.was).toEqual(was)
})
