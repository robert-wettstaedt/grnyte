import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../sync/deviceDatabase.harness'
import { ACCESS_SQL, READER_SQL, toReader, type ReaderRecord } from './reader'

let db: PowerSyncDatabase
let remove: () => Promise<void>

const SEED = [
  `insert into users (id, nid, auth_user_fk) values ('u7', 7, 'me'), ('u8', 8, 'other')`,
  `insert into user_settings (id, auth_user_fk, unit_system) values ('s7', 'me', 'metric')`,
  `insert into role_permissions (id, role, permission) values
    ('p1', 'region_user', 'region.read'), ('p2', 'region_admin', 'region.read'), ('p3', 'region_admin', 'region.admin')`,
  `insert into region_members (id, auth_user_fk, user_fk, region_fk, role, is_active) values
    ('m1', 'me', 7, 1, 'region_user', 1), ('m2', 'me', 7, 2, 'region_admin', 1), ('m3', 'me', 7, 3, 'region_admin', 0),
    ('m4', 'other', 8, 4, 'region_admin', 1)`,
]

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase(SEED))
})
afterEach(() => remove())

const read = async (account: string, region?: string) =>
  toReader(
    (await db.getOptional<ReaderRecord>(READER_SQL, [account])) ?? undefined,
    await db.getAll(ACCESS_SQL, [account]),
    region,
  )

it('reads the person and what each active membership of theirs grants', async () => {
  const reader = await read('me')
  expect(reader).toMatchObject({ id: 7 })
  expect(reader.access.sort((a, b) => a.regionFk - b.regionFk)).toEqual([
    { permissions: ['region.read'], regionFk: 1 },
    { permissions: ['region.read', 'region.admin'], regionFk: 2 },
  ])
})

it('is nobody until the profile has arrived', async () => {
  expect(await read('unknown')).toEqual({ access: [], id: undefined, imperial: false })
})

it('takes the units a person chose, and those of the phone’s region where they chose none', async () => {
  expect((await read('me', 'US')).imperial).toBe(false)
  expect((await read('other', 'US')).imperial).toBe(true)
  expect((await read('other', 'DE')).imperial).toBe(false)
})
