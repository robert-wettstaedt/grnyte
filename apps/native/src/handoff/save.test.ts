import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { deviceDatabase } from '../sync/deviceDatabase.harness'
import { saveFavorite } from './save'

const OFFLINE = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d74'

let db: PowerSyncDatabase
let remove: () => Promise<void>

const favorites = () => db.getAll('select block_fk, user_fk from favorites')
const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(`insert into users (id, nid, auth_user_fk) values ('4', 4, 'account')`)
  await db.execute(`insert into blocks (id, nid, region_fk) values ('7', 7, 1)`)
})

afterEach(() => remove())

describe('saveFavorite', () => {
  it('shows the favorite at once and queues the write for the server', async () => {
    await saveFavorite(db, 'account', { entityId: 7, entityType: 'block', saved: true })

    expect(await favorites()).toEqual([{ block_fk: 7, user_fk: 4 }])
    expect(await queued()).toEqual([
      { args: { entityId: 7, entityType: 'block', saved: true, userId: 4 }, name: 'favorites.set' },
    ])
  })

  it('clears a saved favorite', async () => {
    await saveFavorite(db, 'account', { entityId: 7, entityType: 'block', saved: true })
    await saveFavorite(db, 'account', { entityId: 7, entityType: 'block', saved: false })

    expect(await favorites()).toEqual([])
    expect((await queued()).map(({ args }) => args.saved)).toEqual([true, false])
  })

  it('names a block made offline by its device id, which the server learns with the block', async () => {
    await db.execute(`insert into blocks (id, nid, region_fk) values (?, -3, 1)`, [OFFLINE])

    await saveFavorite(db, 'account', { entityId: -3, entityType: 'block', saved: true })

    expect(await favorites()).toEqual([{ block_fk: -3, user_fk: 4 }])
    expect((await queued()).map(({ args }) => args.entityId)).toEqual([OFFLINE])
  })

  it('rejects and queues nothing while the account has no user on the device', async () => {
    await expect(saveFavorite(db, 'other', { entityId: 7, entityType: 'block', saved: true })).rejects.toThrow()

    expect(await queued()).toEqual([])
  })
})
