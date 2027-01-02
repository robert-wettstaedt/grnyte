import { afterEach, expect, it } from 'vitest'
import { m } from '../paraglide/messages'
import { deviceDatabase } from '../sync/deviceDatabase.harness'
import type { RowsState } from '../sync/read/missing'
import {
  MEMBERS_SQL,
  membersNote,
  membersOf,
  membersState,
  ownerName,
  REGION_SQL,
  regionPage,
  type MemberRow,
  type RegionRecord,
} from './region'

let remove: () => Promise<void> = async () => {}
afterEach(() => remove())

const SEED = [
  `insert into regions (id, nid, name, created_at, created_by) values ('r1', 1, 'Zillertal', '2026-03-01T10:00:00Z', 7)`,
  `insert into users (id, nid, username) values ('u7', 7, 'Mara'), ('u8', 8, 'anton'), ('u9', 9, 'Zoe')`,
  `insert into region_members (id, nid, user_fk, region_fk, role, is_active, invited_by) values
    ('m1', 1, 9, 1, 'region_user', 1, 7), ('m2', 2, 7, 1, 'region_admin', 1, null),
    ('m3', 3, 8, 1, 'region_maintainer', 1, 12), ('m4', 4, 10, 1, 'region_user', 1, null),
    ('m5', 5, 11, 1, 'region_user', 0, null), ('m6', 6, 8, 2, 'region_admin', 1, null)`,
]

const device = async () => {
  const opened = await deviceDatabase(SEED)
  remove = opened.remove
  return opened.db
}

const answered = { answered: true, failed: false }
const unanswered = { answered: false, failed: false }

it('reads a region with its owner, and nothing for one the device does not hold', async () => {
  const db = await device()
  expect(await db.getOptional<RegionRecord>(REGION_SQL, [1])).toEqual({
    createdAt: '2026-03-01T10:00:00Z',
    id: 1,
    name: 'Zillertal',
    owner: 'Mara',
    ownerId: 7,
  })
  expect(await db.getOptional(REGION_SQL, [2])).toBeNull()
})

it('lists the active members of one region by name, the owner as such, with who invited them', async () => {
  const db = await device()
  expect(membersOf(await db.getAll<MemberRow>(MEMBERS_SQL, [1]), 7, 'en')).toEqual([
    { id: 3, name: 'anton', role: m.roles_maintainer() },
    { id: 2, name: 'Mara', role: m.roles_owner() },
    { id: 4, name: m.profile_unknown(), role: m.roles_user() },
    { id: 1, invitedBy: 'Mara', name: 'Zoe', role: m.roles_user() },
  ])
})

it('shows no member rows before the others have arrived, and says why', () => {
  const early = { read: answered, shown: 1, synced: false }
  expect(membersState({ ...early, offline: false })).toBe('loading')
  expect(membersState({ ...early, offline: true })).toBe('notDownloaded')
  expect(membersState({ offline: false, read: { answered: false, failed: true }, shown: 0, synced: false })).toBe(
    'failed',
  )
  expect(membersState({ offline: false, read: unanswered, shown: 0, synced: true })).toBe('loading')
  expect(membersState({ offline: false, read: unanswered, shown: 1, synced: true })).toBe('loading')
  expect(membersState({ offline: true, read: answered, shown: 4, synced: true })).toBe('rows')
})

const retry = () => {}

it('names the owner as soon as the device can, and never calls a living one deleted', () => {
  const owner = (of: { owner: null | string; ownerId: null | number }, state: RowsState) =>
    ownerName(of, state, membersNote(state, retry))
  expect(owner({ owner: 'Mara', ownerId: 7 }, 'notDownloaded')).toBe('Mara')
  expect(owner({ owner: 'Mara', ownerId: 7 }, 'loading')).toBe('Mara')
  expect(owner({ owner: null, ownerId: 7 }, 'rows')).toBe(m.profile_unknown())
  expect(owner({ owner: null, ownerId: 7 }, 'loading')).toBeUndefined()
  expect(owner({ owner: null, ownerId: 7 }, 'notDownloaded')).toBe(m.error_notDownloaded_title())
  expect(owner({ owner: null, ownerId: 7 }, 'failed')).toBe(m.error_generic_title())
  expect(owner({ owner: null, ownerId: null }, 'loading')).toBe(m.profile_deleted())
})

it('says that a region is not found only after the regions have arrived', () => {
  const list = { members: answered, membersSynced: false, offline: false }
  const page = { ...list, locale: 'en', onRetry: retry, read: answered, region: undefined, rows: [], synced: true }
  const title = (of: Partial<typeof page>) => regionPage({ ...page, ...of }).notice?.title
  expect(title({})).toBe(m.regions_notFound())
  expect(title({ synced: false })).toBeUndefined()
  expect(title({ offline: true, synced: false })).toBe(m.error_notDownloaded_title())
  expect(title({ read: { answered: false, failed: true } })).toBe(m.error_generic_title())
})

it('leaves out what is still on its way, so that the page draws a bar for it', () => {
  const region = { createdAt: '2026-03-01T10:00:00Z', id: 1, name: '', owner: null, ownerId: 7 }
  const row = { id: 1, invitedBy: null, name: 'Mara', role: 'region_admin', userId: 7 }
  const list = { members: answered, membersSynced: false, offline: false }
  const page = { ...list, locale: 'en', onRetry: retry, read: answered, region, rows: [row], synced: true }
  expect(regionPage(page)).toMatchObject({
    createdAt: Date.UTC(2026, 2, 1, 10),
    name: m.common_unnamed(),
    notice: undefined,
    title: m.common_unnamed(),
  })
  const waiting = regionPage(page)
  expect([waiting.members, waiting.note, waiting.owner]).toEqual([undefined, undefined, undefined])
  const opening = regionPage({ ...page, region: undefined, synced: false })
  expect([opening.createdAt, opening.name, opening.notice, opening.owner]).toEqual([
    undefined,
    undefined,
    undefined,
    undefined,
  ])
  const here = regionPage({ ...page, membersSynced: true })
  expect(here.members).toEqual([{ id: 1, name: 'Mara', role: m.roles_owner() }])
  expect(here.note).toBeUndefined()
  expect(regionPage({ ...page, offline: true }).note).toMatchObject({
    description: m.error_notDownloaded_body(),
    title: m.error_notDownloaded_title(),
  })
  expect(regionPage({ ...page, members: { answered: false, failed: true } }).note?.action?.label).toBe(m.common_retry())
})
