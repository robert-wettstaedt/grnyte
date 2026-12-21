import { favoriteQueue } from '@grnyte/shared/entities/logbook/favorite/queue'
import { createUploader, enqueue } from '@grnyte/shared/queue/queue'
import { db, send, sent, state } from '@grnyte/shared/queue/queue.harness'
import { expect, it } from 'vitest'
import { queueable } from '../contract/queueable'

const OFFLINE = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'

it('saves a route made offline by its device uuid, and is refused with its create', async () => {
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('2', 2, 'account')`)
  await db.execute(`insert into blocks (id, nid, area_fk, name, "order", region_fk) values ('5', 5, 3, 'Ufo', 0, 1)`)
  const favorite = { entityId: OFFLINE, entityType: 'route', saved: true, userId: 2 } as const
  const route = { blockId: '5', name: 'Neu', uuid: OFFLINE }
  await enqueue(db, 'routes.create', queueable['routes.create'], route as never, 'account')
  await enqueue(db, 'favorites.set', favoriteQueue, favorite, 'account')

  const { nid } = await db.get<{ nid: number }>('select nid from routes where id = ?', [OFFLINE])
  expect(await db.getAll('select route_fk, user_fk from favorites')).toEqual([{ route_fk: nid, user_fk: 2 }])
  expect(favoriteQueue.refersTo?.(favorite)).toEqual([OFFLINE])

  state.answers = [{ json: { message: 'nope' }, ok: false, status: 400 }]
  await createUploader({ entries: queueable, send })(db)

  expect(sent.map((body) => body.name)).toEqual(['routes.create'])
  expect(await db.getAll("select name from write_outcomes where status = 'refused' order by name")).toEqual([
    { name: 'favorites.set' },
    { name: 'routes.create' },
  ])
})
