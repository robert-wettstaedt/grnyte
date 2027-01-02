import { eventCard } from '@grnyte/shared/entities/feed/event/card/card'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import { KINDS, KINDS_SQL } from '@grnyte/shared/entities/feed/event/read/kinds.fixture'
import { cardsOf, windowParameters, type WindowRow } from '@grnyte/shared/entities/feed/event/read/window'
import { cardRow, EVENT_CARD, storedCard } from '@grnyte/shared/powersync/cardTree'
import { EVENT_WINDOW_SQL } from '@grnyte/shared/powersync/sql'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { m } from '../../paraglide/messages'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { sentenceOf } from '../entry/sentence/words'
import { toEvent } from './event'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase(KINDS_SQL))
})
afterEach(() => remove())

const events = async (membersSynced = true) =>
  cardsOf(await db.getAll<WindowRow>(EVENT_WINDOW_SQL, windowParameters({ limit: 50 }))).map((card) =>
    toEvent(card, { membersSynced, regions: new Map([[1, 'Frankenjura']]) }),
  )
const views = async (membersSynced?: boolean) =>
  groupEvents(await events(membersSynced)).map((group) => eventCard(group, 1))
/** The sentence, or nothing while it waits for a name. */
const said = (view: Awaited<ReturnType<typeof views>>[number]) => {
  const parts = sentenceOf(view)
  return parts.some(({ kind }) => kind === 'waiting') ? undefined : parts.map(({ text }) => text).join('')
}
/** The entry of the event with these columns, by its place in the fixture. */
const at = (columns: object) =>
  KINDS.findIndex(({ event }) => Object.entries(columns).every(([key, value]) => event[key] === value))
const SEND = at({ ascent_fk: 40, verb: 'create' })
const EDIT = at({ ascent_fk: 40, verb: 'update' })

it('reads a row of the server as the card it came from, for each kind of event', async () => {
  const cards = cardsOf(await db.getAll<WindowRow>(EVENT_WINDOW_SQL, windowParameters({ limit: 50 })))
  const context = { membersSynced: true, regions: new Map([[1, 'Frankenjura']]) }
  // Over the wire as JSON, as the app server answers it.
  const sent = cards.map((card) => JSON.parse(JSON.stringify(cardRow(EVENT_CARD, JSON.parse(card)))) as object)
  const back = sent.map((row) => JSON.stringify(storedCard(EVENT_CARD, row)))
  expect(cards).toHaveLength(KINDS.length)
  expect(back.map((card) => toEvent(card, context))).toEqual(cards.map((card) => toEvent(card, context)))
})

it('says for each kind of event what the web says', async () => {
  expect((await views()).map(said)).toEqual(KINDS.map(({ sentence }) => sentence))
})

it('carries what an ascent shows: the route, both grades and ratings, the note, the day and the photo', async () => {
  expect((await views())[SEND].rows).toMatchObject([
    {
      ascent: { gradeFk: 11, humidity: 45, rating: 2, temperature: 8 },
      entity: {
        ascentType: 'flash',
        files: [{ id: 'photo', ofAscent: true }],
        gradeFk: 12,
        name: 'Riss',
        rating: 3,
        routeId: 30,
      },
      note: 'Soft.',
    },
  ])
  expect((await events())[SEND].entity?.climbedAt).toBe(Date.UTC(2026, 9, 3))
})

it('gives a video its guid, by which the sentence tells it from a photo', async () => {
  const video = (await events())[at({ file_fk: 'video' })].entity
  expect(video).toMatchObject({ files: [{ bunnyStreamFk: 'stream', guid: 'stream', readiness: 'ready' }], routeId: 30 })
})

it('waits for a name while the members sync, and says "Someone" once it never comes', async () => {
  await db.execute('delete from users where nid = 5')
  const [send, edit, role] = [SEND, EDIT, at({ subject_fk: 5, verb: 'update' })]
  const arriving = await views(false)
  expect([send, edit, role].map((index) => said(arriving[index]))).toEqual([undefined, undefined, undefined])
  expect(arriving[send].actor).toEqual({ id: 5, name: '' })

  const synced = await views()
  const someone = m.profile_unknown()
  expect(said(synced[send])).toBe(`${someone} flashed Riss`)
  expect(synced[send].actor).toEqual({ id: null, name: someone })
  expect(said(synced[edit])).toContain(someone)
  expect(said(synced[role])).toBe(`Tomas changed the role of ${someone}`)
})

it('names an account that is gone, for who acted and who reacted', async () => {
  await db.execute(`update events set actor_fk = null where nid = ${100 + SEND}`)
  await db.execute(`insert into reactions (id, nid, event_fk, region_fk, user_fk, type, body, created_at) values
    ('r1', 1, ${100 + SEND}, 1, null, 'emoji', '🔥', '2026-12-01'), ('r2', 2, ${100 + SEND}, 1, 2, 'emoji', '🔥', '2026-12-02')`)
  const event = (await events())[SEND]
  expect(event.actor).toEqual({ id: null, name: m.profile_deleted() })
  expect(event.reactions).toEqual([
    { emoji: '🔥', userFk: null, userName: m.profile_deleted() },
    { emoji: '🔥', userFk: 2, userName: 'Tomas' },
  ])
})

it('keeps the entry of an ascent that is gone, without a claim', async () => {
  await db.execute(`update ascents set accolade = '{"kind":"ceiling"}'`)
  expect((await views())[SEND].accolade).toMatchObject({ accolade: { kind: 'ceiling' } })
  await db.execute('delete from ascents')
  const view = (await views())[SEND]
  expect(view.accolade).toBeUndefined()
  expect(view.rows[0].entity).toBeUndefined()
  expect(said(view)).toContain('Mara')
})

it('names the region of an import', async () => {
  expect((await events())[at({ batch: 'guide' })]).toMatchObject({ batchSize: 5, region: { name: 'Frankenjura' } })
})

it('names the place an event happened in, for the entries that fold several', async () => {
  const [all, places] = [await events(), { ascent_fk: 40, block_fk: 21, file_fk: 'photo', route_fk: 30 }]
  const parents = Object.entries(places).map(([key, id]) => all[at({ [key]: id })])
  expect(parents.map(({ parentEntity }) => parentEntity?.name)).toEqual(['Riss', 'Steinbruch', undefined, 'Nordblock'])
  expect(parents.map(({ parent }) => parent)).toEqual([
    { id: 30, type: 'route' },
    { id: 10, type: 'area' },
    { id: 40, type: 'ascent' },
    { id: 20, type: 'block' },
  ])
})

it('says where a place lies, the nearest last, and nothing about one that is gone', async () => {
  await db.execute('update areas set parent_fk = null, type = ?', ['sector'])
  await db.execute(
    `insert into areas (id, nid, name, region_fk, type) values ('top', 99, 'Frankenjura Nord', 1, 'area')`,
  )
  await db.execute('update areas set parent_fk = 99 where nid = 10')
  await db.execute(`update blocks set name = '', "order" = 2 where nid = 20`)
  const of = async (columns: object) => (await events())[at(columns)].entity
  expect(await of({ block_fk: 21 })).toMatchObject({ places: ['Steinbruch'] })
  expect(await of({ route_fk: 30 })).toMatchObject({ places: ['Steinbruch', 'Block 3'] })
  expect(await of({ area_fk: 10 })).toMatchObject({ places: ['Frankenjura Nord'], sector: true })
  await db.execute('update areas set parent_fk = null')
  expect(await of({ area_fk: 10 })).toMatchObject({ places: [] })

  expect(await of({ file_fk: 'video' })).toMatchObject({ places: ['Steinbruch', 'Block 3'] })
  await db.execute('delete from routes')
  expect((await of({ file_fk: 'video' }))?.places).toBeUndefined()
})

it('says where a block stands, and whether that is a guess', async () => {
  const of = async () => (await events())[at({ block_fk: 21 })].entity?.geolocation
  expect(await of()).toBeUndefined()
  await db.execute(
    `insert into geolocations (id, nid, block_fk, region_fk, lat, long, estimated) values ('g', 7, 21, 1, 48.1, 7.8, 0)`,
  )
  await db.execute('update blocks set geolocation_fk = 7 where nid = 21')
  expect(await of()).toEqual({ estimated: false, lat: 48.1, long: 7.8 })
  await db.execute('update geolocations set estimated = 1')
  expect(await of()).toEqual({ estimated: true, lat: 48.1, long: 7.8 })
  await db.execute('update geolocations set lat = null')
  expect(await of()).toBeUndefined()
})
