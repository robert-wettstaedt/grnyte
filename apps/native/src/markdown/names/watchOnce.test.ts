import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { watchOnce } from './watchOnce'

let db: PowerSyncDatabase
let remove: () => Promise<void>

const SCALE = 'select grading_scale from user_settings where auth_user_fk = ?'

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into user_settings (id, auth_user_fk, grading_scale) values ('1', 'me', 'V'), ('2', 'other', 'FB')`,
  ]))
})
afterEach(() => remove())

it('has the answer at once for whoever reads it next', async () => {
  const first = watchOnce(db, SCALE, ['me'])
  await expect.poll(() => first.state.data).toEqual([{ grading_scale: 'V' }])
  expect(watchOnce(db, SCALE, ['me'])).toBe(first)
})

it('keeps the answers of other parameters apart', async () => {
  watchOnce(db, SCALE, ['me'])
  await expect.poll(() => watchOnce(db, SCALE, ['other']).state.data).toEqual([{ grading_scale: 'FB' }])
})

it('follows a change', async () => {
  const watch = watchOnce(db, SCALE, ['me'])
  await expect.poll(() => watch.state.data).toEqual([{ grading_scale: 'V' }])
  await db.execute(`update user_settings set grading_scale = 'FB' where id = '1'`)
  await expect.poll(() => watch.state.data).toEqual([{ grading_scale: 'FB' }])
})

it('keeps its rows when a write changes none of them', async () => {
  const watch = watchOnce<{ grading_scale: string }>(db, SCALE, ['me'])
  await expect.poll(() => watch.state.data).toEqual([{ grading_scale: 'V' }])
  const before = watch.state.data
  const { lastUpdated } = watch.state
  await db.execute(`update user_settings set grading_scale = 'V' where id = '1'`)
  await db.execute(`update user_settings set grading_scale = 'V' where id = '2'`)
  await expect.poll(() => watch.state.lastUpdated).not.toEqual(lastUpdated)
  expect(watch.state.data).toBe(before)
})
