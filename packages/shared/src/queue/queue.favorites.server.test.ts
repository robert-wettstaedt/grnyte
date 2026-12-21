import { favoriteQueue } from '#entities/logbook/favorite/queue'
import { enqueue, type QueueEntry } from '#queue/queue'
import { db } from '#queue/queue.harness'
import { beforeEach, describe, expect, it } from 'vitest'

const ROUTE = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d73'

type Set = { entityId: number | string; entityType: 'area' | 'block' | 'route'; saved: boolean; userId: number }
const tap = (entityId: number | string, saved: boolean) =>
  enqueue(
    db,
    'favorites.set',
    favoriteQueue as QueueEntry<Set>,
    { entityId, entityType: 'route', saved, userId: 2 },
    'account',
  )
const saved = () =>
  db.getAll<{ id: string; route_fk: number; user_fk: number }>(
    'select id, route_fk, user_fk from favorites order by route_fk',
  )

describe('a favorite tap on the device', () => {
  beforeEach(async () => {
    await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
    await db.execute(`insert into areas (id, nid, name, region_fk, type) values ('3', 3, 'Wolfsschlucht', 1, 'sector')`)
    await db.execute(`insert into blocks (id, nid, area_fk, name, "order", region_fk) values ('5', 5, 3, 'Ufo', 0, 1)`)
    await db.execute(`insert into routes (id, nid, block_fk, name, region_fk) values (?, 7, 5, 'Karma', 1)`, [ROUTE])
  })

  it('shows a save at once, and an unsave takes the row the server synced', async () => {
    await tap(7, true)
    expect(await saved()).toEqual([{ id: `favorite:route:${ROUTE}`, route_fk: 7, user_fk: 2 }])

    await db.execute(`delete from favorites`)
    await db.execute(`insert into favorites (id, nid, route_fk, user_fk, region_fk) values ('41', 41, 7, 2, 1)`)
    await tap(7, false)
    expect(await saved()).toEqual([])
  })

  it('holds one row however often it is tapped', async () => {
    await tap(7, true)
    await tap(7, false)
    await tap(7, true)
    await tap(7, true)

    expect(await saved()).toHaveLength(1)
  })
})
