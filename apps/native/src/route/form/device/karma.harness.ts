import type { AbstractPowerSyncDatabase } from '@powersync/common'

export const KARMA = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'

/** Route 7 with every field filled, and Cem, a first ascensionist of its region who is not on it. */
export async function addKarma(db: AbstractPowerSyncDatabase) {
  await db.execute(
    `insert into routes (id, nid, name, description, grade_fk, rating, first_ascent_year, block_fk, region_fk)
      values (?, 7, 'Karma', 'Sit start', 11, 3, 2019, 4, 1)`,
    [KARMA],
  )
  await db.execute(`insert into routes_to_tags (id, route_fk, tag_fk, region_fk) values
    (uuid(), 7, 'high', 1), (uuid(), 7, 'SD', 1)`)
  await db.execute(`insert into first_ascensionists (id, nid, name, user_fk, region_fk) values
    (uuid(), 1, 'Ada', 5, 1), (uuid(), 2, 'Bea', null, 1), (uuid(), 3, 'Cem', null, 1)`)
  await db.execute(`insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk, region_fk)
    values (uuid(), 1, 7, 1, 1), (uuid(), 2, 7, 2, 1)`)
}
