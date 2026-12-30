import { queuedIntents } from '@grnyte/shared/queue/queue'
import { expect, it } from 'vitest'
import { take } from '../../../forms/edit/state/taken'
import { ACCOUNT, offlineDevice, OPEN } from '../../../forms/refused/refused.harness'
import { readEditedRoute } from './editedRoute'
import { addKarma } from './karma.harness'
import { readRouteEdit } from './openedRoute'
import { saveRoute } from './saveRoute'
import { LISTS, replaced, type RouteValues } from './values'

const [ADA, BEA, CEM] = [
  { name: 'Ada', userFk: 5 },
  { name: 'Bea', userFk: null },
  { name: 'Cem', userFk: null },
]

const { device, notices, refuse, saveOpened } = offlineDevice(async (db) => {
  await addKarma(db)
  await offer(['high', 'SD', 'crimpy', 'slab'], db)
})

async function edit(change: Partial<RouteValues>) {
  const { values: seed } = (await readEditedRoute(device.db, '7', false))!
  const values = { ...seed, ...change }
  await saveRoute(device.db, { account: ACCOUNT, id: '7', values, was: replaced(seed, values) }, OPEN)
}
/** The tags of the region. */
async function offer(tags: string[], db = device.db) {
  await db.execute('delete from regions')
  await db.execute(`insert into regions (id, nid, name, settings) values ('1', 1, 'Region', ?)`, [
    JSON.stringify({ tags }),
  ])
}
/** The server's copy of the route, which replaces the row and its lists. */
async function sync({ people = [1, 2], set = '', tags = ['high', 'SD'] } = {}) {
  const { db } = device
  await db.execute('delete from routes_to_tags')
  await db.execute('delete from routes_to_first_ascensionists')
  await db.execute(
    `insert into routes_to_tags (id, route_fk, tag_fk, region_fk) select uuid(), 7, value, 1 from json_each(?)`,
    [JSON.stringify(tags)],
  )
  await db.execute(
    `insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk, region_fk)
      select uuid(), value, 7, value, 1 from json_each(?)`,
    [JSON.stringify(people)],
  )
  await db.execute(
    `update routes set name = 'Karma', description = 'Sit start', grade_fk = 11, rating = 3, first_ascent_year = 2019,
      pending = null${set} where nid = 7`,
  )
}
const opened = async () => (await readRouteEdit(undefined)(device.db, '7', false))!.refused!
/** Opens the refused edit and saves it as the form does. Answers what is queued then. */
const saveAgain = async () =>
  saveOpened(await opened(), replaced, (edit, saving) =>
    saveRoute(device.db, { account: ACCOUNT, id: '7', ...edit }, saving),
  )
const sorted = (people: { name: string }[]) => people.map(({ name }) => name).sort()

it('reads a route without a refused edit as it is', async () => {
  expect(await readRouteEdit(undefined)(device.db, '7', false)).toEqual(await readEditedRoute(device.db, '7', false))
  expect(await readRouteEdit(undefined)(device.db, '8', false)).toBeNull()
})

it('opens every field as it was entered', async () => {
  const values: RouteValues = {
    description: 'From the pocket',
    firstAscensionists: [ADA, CEM],
    firstAscentYear: 2020,
    gradeFk: 12,
    name: 'Karma sit',
    rating: 2,
    tags: ['high', 'crimpy'],
  }
  await edit(values)
  await refuse()
  await sync()

  const { form, reason } = await opened()
  expect({ ...form.values, tags: form.values.tags.sort() }).toEqual({ ...values, tags: values.tags.sort() })
  expect(reason).toEqual({ line: 'Nope.' })
})

it('opens what was cleared as cleared, and sends it again', async () => {
  await edit({ firstAscensionists: [], firstAscentYear: null, gradeFk: null, rating: null, tags: [] })
  await refuse()
  await sync()

  expect((await opened()).form.values).toEqual({
    description: 'Sit start',
    firstAscensionists: [],
    firstAscentYear: null,
    gradeFk: null,
    name: 'Karma',
    rating: null,
    tags: [],
  })
  const [args] = await saveAgain()
  expect(args).toMatchObject({ firstAscensionists: [], firstAscentYear: '', gradeFk: '', rating: '', tags: [] })
  expect(await notices()).toEqual([])
})

it('keeps the tag and the first ascensionist that somebody else added after the refusal', async () => {
  await edit({ firstAscensionists: [ADA, BEA, { name: 'Dan', userFk: null }], tags: ['high', 'SD', 'crimpy'] })
  await refuse()
  await sync({ people: [1, 2, 3], tags: ['high', 'SD', 'slab'] })

  const [args] = await saveAgain()

  expect((args.tags as string[]).sort()).toEqual(['SD', 'crimpy', 'high', 'slab'])
  expect((args.was as RouteValues).tags.sort()).toEqual(['SD', 'high', 'slab'])
  expect(sorted(args.firstAscensionists as (typeof ADA)[])).toEqual(['Ada', 'Bea', 'Cem', 'Dan'])
  expect(sorted((args.was as RouteValues).firstAscensionists)).toEqual(['Ada', 'Bea', 'Cem'])
  expect(await notices()).toEqual([])
})

it('takes off only what the refused edit took off', async () => {
  await edit({ firstAscensionists: [ADA], tags: ['high'] })
  await refuse()
  await sync({ people: [1, 2, 3], tags: ['high', 'SD', 'slab'] })

  const { values } = (await opened()).form
  expect(values.tags).toEqual(['high', 'slab'])
  expect(sorted(values.firstAscensionists)).toEqual(['Ada', 'Cem'])
})

it('sends the lists again although the row still shows them', async () => {
  await edit({ firstAscensionists: [ADA, CEM], tags: ['high', 'crimpy'] })
  await refuse()

  const [args] = await saveAgain()

  expect((args.tags as string[]).sort()).toEqual(['crimpy', 'high'])
  expect((args.was as RouteValues).tags.sort()).toEqual(['SD', 'high'])
  expect(sorted((args.was as RouteValues).firstAscensionists)).toEqual(['Ada', 'Bea'])
  expect(await notices()).toEqual([])
})

it('asks about the grade that somebody else changed, and shows the own change of the tags', async () => {
  await edit({ gradeFk: 12, tags: ['high', 'SD', 'crimpy'] })
  await refuse([{ at: null, by: 5, field: 'gradeFk' }])
  await sync({ set: ', grade_fk = 10' })

  const { choices, values } = (await opened()).form
  expect(choices).toMatchObject([{ field: 'gradeFk', mine: 12, theirs: 10 }])
  expect(values).toMatchObject({ gradeFk: 12, tags: ['SD', 'high', 'crimpy'] })
})

it.each([
  ['with the server’s copy there', true],
  ['while the row still shows it', false],
])('leaves out an added tag that the region has removed, %s', async (_when, synced) => {
  await edit({ name: 'Karma sit', tags: ['high', 'SD', 'crimpy'] })
  await refuse()
  if (synced) await sync()
  // The route has "SD" still, which stays.
  await offer(['high'])

  expect((await opened()).form.values.tags.sort()).toEqual(['SD', 'high'])
  expect((await saveAgain())[0].was).toEqual({ name: 'Karma' })
})

it.each([
  [
    'added',
    { people: [1, 2, 3], tags: ['high', 'SD', 'slab'] },
    ['high', 'SD', 'crimpy'],
    ['SD', 'crimpy', 'high', 'slab'],
  ],
  ['taken off', { people: [2], tags: ['SD'] }, ['high'], []],
])('saves what an open form took over after a conflict in the grade: %s by both', async (_, theirs, own, left) => {
  const { values: seed } = (await readEditedRoute(device.db, '7', false))!
  const values = { ...seed, gradeFk: 12, tags: own }
  await sync({ ...theirs, set: ", grade_fk = 14, description = 'Stand start'" })
  const { values: stored } = (await readEditedRoute(device.db, '7', false))!
  const stays = (field: string) => field === 'gradeFk'
  const next = take({ counts: {}, opened: seed, seed }, { lists: LISTS, stays, stored, values })!
  const now = { ...values, ...next.change }
  const was = replaced({ ...next.taken.seed, gradeFk: 14 }, now)
  await saveRoute(device.db, { account: ACCOUNT, id: '7', values: now, was }, OPEN)
  const [{ args }] = await queuedIntents(device.db)
  const sent = JSON.parse(args)
  expect(sent.was).toMatchObject({ gradeFk: '14', tags: stored.tags })
  // Unchanged, so the server leaves both as the other person made them.
  expect(Object.keys(sent.was).sort()).toEqual(['gradeFk', 'tags'])
  expect([...sent.tags].sort()).toEqual(left)
  expect(now.description).toBe('Stand start')
  expect(sorted(now.firstAscensionists)).toEqual(sorted(stored.firstAscensionists))
})
