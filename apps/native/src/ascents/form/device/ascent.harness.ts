import type { AbstractPowerSyncDatabase } from '@powersync/common'

export const ASCENT = '2e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'

/** Ascent 9 of route 7 with every field filled, by user 4, who is signed in as `account`. */
export async function addAscent(db: AbstractPowerSyncDatabase) {
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('4', 4, 'account')`)
  await db.execute(`insert into routes (id, nid, name, region_fk) values (uuid(), 7, 'Karma', 1)`)
  await db.execute(
    `insert into ascents (id, uuid, nid, created_by, date_time, grade_fk, humidity, notes, rating, region_fk, route_fk,
      temperature, type) values (?1, ?1, 9, 4, '2026-04-12', 11, 60, 'Left heel', 3, 1, 7, 14, 'redpoint')`,
    [ASCENT],
  )
}
