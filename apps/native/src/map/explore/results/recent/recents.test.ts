import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../../sync/deviceDatabase.harness'
import { forget, forgetAll, RECENTS_SQL, remember } from './recents'

let db: PowerSyncDatabase
let remove: () => Promise<void>

const texts = async () => (await db.getAll<{ text: string }>(RECENTS_SQL)).map(({ text }) => text)
const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString()

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
})

afterEach(() => remove())

it('lists the newest first', async () => {
  await remember(db, 'Egg', at(1))
  await remember(db, 'Slab', at(2))
  expect(await texts()).toEqual(['Slab', 'Egg'])
})

it('keeps one per text whatever its case, as it was typed last', async () => {
  await remember(db, 'Über', at(1))
  await remember(db, 'Slab', at(2))
  await remember(db, ' ÜBER ', at(3))
  expect(await texts()).toEqual(['ÜBER', 'Slab'])
})

it('keeps the last 8', async () => {
  for (let minute = 1; minute <= 10; minute++) await remember(db, `Search ${minute}`, at(minute))
  expect(await texts()).toEqual([10, 9, 8, 7, 6, 5, 4, 3].map((minute) => `Search ${minute}`))
  expect(await db.getAll('select id from recent_searches')).toHaveLength(8)
})

it('does not keep a blank', async () => {
  await remember(db, '  ', at(1))
  expect(await texts()).toEqual([])
})

it('removes one, and all', async () => {
  await remember(db, 'Egg', at(1))
  await remember(db, 'Slab', at(2))
  const [slab] = await db.getAll<{ id: string }>(RECENTS_SQL)
  await forget(db, slab.id)
  expect(await texts()).toEqual(['Egg'])
  await forgetAll(db)
  expect(await texts()).toEqual([])
})
