import { afterEach, expect, it } from 'vitest'
import { m } from '../paraglide/messages'
import { deviceDatabase } from '../sync/deviceDatabase.harness'
import { regionList, REGIONS_SQL, type RegionRow } from './regions'

let remove: () => Promise<void>
afterEach(() => remove())

const list = async (seed: string[]) => {
  const device = await deviceDatabase(seed)
  remove = device.remove
  return regionList(await device.db.getAll<RegionRow>(REGIONS_SQL, ['me']), 'en')
}

it('lists the active memberships of the account by name, each with its role', async () => {
  const regions = await list([
    `insert into regions (id, nid, name) values ('r1', 1, 'Zillertal'), ('r2', 2, 'Albarracín'), ('r3', 3, 'Left'),
      ('r4', 4, 'Theirs')`,
    `insert into region_members (id, auth_user_fk, user_fk, region_fk, role, is_active) values
      ('m1', 'me', 7, 1, 'region_user', 1), ('m2', 'me', 7, 2, 'region_admin', 1), ('m3', 'me', 7, 3, 'region_admin', 0),
      ('m4', 'other', 8, 4, 'region_admin', 1)`,
  ])
  expect(regions).toEqual([
    { id: 2, name: 'Albarracín', role: m.roles_admin() },
    { id: 1, name: 'Zillertal', role: m.roles_user() },
  ])
})

it('has no name for a region whose row is missing, and never shows an empty name', async () => {
  const regions = await list([
    `insert into regions (id, nid, name) values ('r2', 2, '')`,
    `insert into region_members (id, auth_user_fk, user_fk, region_fk, role, is_active) values
      ('m1', 'me', 7, 1, 'region_maintainer', 1), ('m2', 'me', 7, 2, 'retired_role', 1)`,
  ])
  expect(regions).toEqual([
    { id: 1, name: undefined, role: m.roles_maintainer() },
    { id: 2, name: m.common_unnamed(), role: undefined },
  ])
})
