import { KINDS_SQL } from '@grnyte/shared/entities/feed/event/read/kinds.fixture'
import { INBOX_SQL } from '@grnyte/shared/powersync/sql'
import type { NotificationSourceType } from '@grnyte/shared/push/sourceType'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { m } from '../../paraglide/messages'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { toInboxRow, type StoredNotification } from './row'

let db: PowerSyncDatabase
let remove: () => Promise<void>

const TOMAS = 2
const removed = JSON.stringify([{ kind: 'route', name: 'Riss' }])

/** One stored notification of each kind, with what the PWA shows for it: the message, what stands at the start, and
 *  the kind of thing under the sentence. The newest first, as the inbox lists them. */
const KINDS = {
  ascent_deleted: { columns: { ascent_fk: 40 }, key: 'notifications_ascentDeleted', lead: 'person' },
  ascent_edited: { about: 'ascent', columns: { ascent_fk: 40 }, key: 'notifications_ascentEdited', lead: 'person' },
  comment: {
    about: 'route',
    columns: { event_fk: 7, reaction_fk: 8, route_fk: 30 },
    key: 'notifications_comment',
    lead: 'person',
  },
  comment_reaction: { about: 'block', columns: { block_fk: 20 }, key: 'notifications_commentReaction', lead: 'person' },
  comment_reply: { about: 'area', columns: { area_fk: 10 }, key: 'notifications_commentReply', lead: 'person' },
  community_favorite: {
    about: 'ascent',
    actor: null,
    columns: { ascent_fk: 40 },
    key: 'notifications_communityFavorite',
    lead: 'award',
  },
  content_removed: {
    actor: null,
    columns: { decision_fk: 3, metadata: removed },
    key: 'notifications_contentRemoved',
    lead: 'trash',
  },
  content_reported: {
    actor: null,
    columns: { metadata: '{"kind":"comment"}' },
    key: 'notifications_contentReportedComment',
    lead: 'flag',
  },
  content_restored: {
    actor: null,
    columns: { decision_fk: 3, metadata: removed },
    key: 'notifications_contentRestored',
    lead: 'trash',
  },
  invitation_received: { columns: { subject_fk: TOMAS }, key: 'notifications_invitationReceived', lead: 'person' },
  invite_accepted: { columns: { subject_fk: TOMAS }, key: 'notifications_inviteAccepted', lead: 'person' },
  membership_removed: { columns: { subject_fk: TOMAS }, key: 'notifications_membershipRemoved', lead: 'person' },
  mention: { about: 'route', columns: { route_fk: 30 }, key: 'notifications_mention', lead: 'person' },
  reaction: { about: 'ascent', columns: { ascent_fk: 40 }, key: 'notifications_reaction', lead: 'person' },
  report_closed: {
    actor: null,
    columns: { metadata: '{"kind":"route","name":"Riss","outcome":"stays"}' },
    key: 'notifications_reportStays',
    lead: 'flag',
  },
  role_changed: {
    columns: { metadata: 'region_maintainer', subject_fk: TOMAS },
    key: 'notifications_roleChanged',
    lead: 'person',
  },
  video_ready: { about: 'route', columns: { file_fk: 'video' }, key: 'notifications_videoReady', lead: 'video' },
} satisfies Record<
  NotificationSourceType,
  { about?: string; actor?: null; columns: Record<string, number | string>; key: string; lead: string }
>
const TYPES = Object.keys(KINDS) as NotificationSourceType[]

const quoted = (value: null | number | string) => (typeof value === 'string' ? `'${value}'` : String(value))
const notification = (nid: number, sourceType: string, columns: Record<string, null | number | string> = {}) => {
  const row = {
    actor_fk: TOMAS,
    created_at: `2026-11-${String(30 - nid).padStart(2, '0')}T10:00:00Z`,
    id: `n${nid}`,
    nid,
    region_fk: 1,
    source_type: sourceType,
    ...columns,
  }
  return `insert into notifications (${Object.keys(row).join(', ')}) values (${Object.values(row).map(quoted).join(', ')})`
}

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    ...KINDS_SQL,
    ...TYPES.map((type, index) => {
      const kind: { actor?: null; columns: Record<string, number | string> } = KINDS[type]
      return notification(index + 1, type, { ...kind.columns, ...('actor' in kind ? { actor_fk: null } : {}) })
    }),
  ]))
})
afterEach(() => remove())

const stored = async () =>
  (await db.getAll<{ row: string }>(INBOX_SQL)).map(({ row }) => JSON.parse(row) as StoredNotification)
const one = { membersSynced: true, regions: new Map([[1, 'Frankenjura']]) }
const two = {
  membersSynced: true,
  regions: new Map([
    [1, 'Frankenjura'],
    [2, 'Harz'],
  ]),
}
const items = async (context = one) => (await stored()).map((row) => toInboxRow(row, context, false))

it('gives each kind of notification the message the PWA shows, newest first', async () => {
  expect((await items()).map((item) => [item?.source.sourceType, item?.view.sentence.key])).toEqual(
    TYPES.map((type) => [type, KINDS[type].key]),
  )
})

it('gives the sentence its values: who acted, the role in words, the named thing', async () => {
  const params = Object.fromEntries(
    (await items()).map((item) => [item?.source.sourceType, item?.view.sentence.params]),
  )
  expect(params.mention).toMatchObject({ actor: 'Tomas' })
  expect(params.role_changed).toMatchObject({ actor: 'Tomas', role: m.roles_maintainer() })
  expect(params.content_removed).toMatchObject({ count: 1, name: 'Riss' })
  expect(params.report_closed).toMatchObject({ name: 'Riss' })
})

it('puts a symbol, the video or the person at the start, as the PWA does', async () => {
  const leads = (await items()).map((item) => {
    const lead = item?.view.lead
    return lead?.kind === 'symbol' ? lead.icon : lead?.kind
  })
  expect(leads).toEqual(TYPES.map((type) => KINDS[type].lead))
  expect((await items())[TYPES.indexOf('video_ready')]?.view.lead).toEqual({ guid: 'stream', kind: 'video' })
  expect((await items())[TYPES.indexOf('mention')]?.view.lead).toEqual({ kind: 'person', name: 'Tomas' })
})

it('names the thing under the sentence, and none where the sentence says it all or it is a person', async () => {
  const about = (await items()).map((item) => item?.view.about?.ref.type)
  expect(about).toEqual(TYPES.map((type) => ('about' in KINDS[type] ? KINDS[type].about : undefined)))
})

it('hangs a ready video on its route, never on the file', async () => {
  expect((await items())[TYPES.indexOf('video_ready')]?.view.about).toMatchObject({
    entity: { gradeFk: 12, name: 'Riss', routeId: 30 },
    ref: { id: '30', type: 'route' },
  })
})

it('shows an ascent as its route with how it was climbed, and without its photos', async () => {
  expect((await items())[TYPES.indexOf('ascent_edited')]?.view.about).toMatchObject({
    entity: { ascentType: 'flash', files: [], gradeFk: 12, name: 'Riss', rating: 3 },
    ref: { id: '40', type: 'ascent' },
  })
})

it('keeps the reference of a thing that is gone, without the thing', async () => {
  await db.execute(notification(20, 'mention', { route_fk: 39 }))
  expect((await items()).at(-1)?.view.about).toEqual({ entity: undefined, ref: { id: '39', type: 'route' } })
})

it('shows a ready video whose route is gone as gone, not as a thing without a name', async () => {
  const video = async () => (await items())[TYPES.indexOf('video_ready')]?.view.about
  const ref = (await video())?.ref
  await db.execute('delete from routes where nid = ?', [Number(ref?.id)])
  expect(await video()).toEqual({ entity: undefined, ref })
})

it('hands the page the stored ids a row opens with', async () => {
  const sources = (await items()).map((item) => item?.source)
  expect(sources[TYPES.indexOf('comment')]).toEqual({
    commentId: 8,
    decisionId: undefined,
    eventId: 7,
    fileId: undefined,
    regionId: 1,
    sourceType: 'comment',
  })
  expect(sources[TYPES.indexOf('content_removed')]).toMatchObject({ decisionId: 3 })
  expect(sources[TYPES.indexOf('video_ready')]).toMatchObject({ fileId: 'video' })
})

it('carries the id, the time and whether it was unread on arrival', async () => {
  const [row] = await stored()
  expect(toInboxRow(row, one, true)?.view).toMatchObject({
    createdAt: Date.parse('2026-11-29T10:00:00Z'),
    id: 1,
    unread: true,
  })
  expect(toInboxRow(row, one, false)?.view.unread).toBe(false)
})

it('names the region only for a reader of more than one', async () => {
  expect((await items(one)).every((item) => item?.view.region === undefined)).toBe(true)
  expect((await items(two)).every((item) => item?.view.region === 'Frankenjura')).toBe(true)
})

it('waits for a name on its way, and names nobody who left', async () => {
  await db.execute(notification(20, 'mention', { actor_fk: 77, route_fk: 30 }))
  await db.execute(notification(21, 'mention', { actor_fk: null, route_fk: 30 }))
  const [deleted, unknown] = (await items()).slice(-2).reverse()
  const [, waiting] = (await items({ ...one, membersSynced: false })).slice(-2).reverse()
  expect(waiting?.view).toMatchObject({
    lead: { kind: 'person', name: undefined },
    sentence: { params: { actor: '' } },
  })
  expect(unknown?.view).toMatchObject({ lead: { name: null }, sentence: { params: { actor: m.profile_unknown() } } })
  expect(deleted?.view).toMatchObject({ lead: { name: null }, sentence: { params: { actor: m.profile_deleted() } } })
})

it('falls back to the person when a ready video is gone', async () => {
  await db.execute(notification(20, 'video_ready', { file_fk: 'gone' }))
  expect((await items()).at(-1)?.view).toMatchObject({ about: undefined, lead: { kind: 'person', name: 'Tomas' } })
})

it('leaves out a kind this build does not know', async () => {
  await db.execute(notification(20, 'poke', { route_fk: 30 }))
  expect((await items()).at(-1)).toBeUndefined()
})
