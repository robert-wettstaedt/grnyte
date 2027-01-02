import { createUploader } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { READ_MOVING } from './moving'
import { storeMove } from './save'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    // The slots run against the numbers.
    `insert into blocks (id, nid, name, area_fk, region_fk, "order") values
      ('${id(13)}', 13, 'First', 3, 1, 0), ('${id(12)}', 12, null, 3, 1, 1), ('${id(11)}', 11, 'Third', 3, 1, 2)`,
  ]))
})
afterEach(() => remove())

const read = (key: string) => READ_MOVING.block(db, key, false)

it('reads one by its number or its own id, with its name', async () => {
  const one = { ids: [13], kind: 'block', name: 'First', parentId: 3, regionFk: 1, uuids: [id(13)] }
  expect(await read('13')).toEqual(one)
  expect(await read(id(13))).toEqual(one)
})

it('reads several in the order of the key, without a name', async () => {
  expect(await read('13,12,11')).toEqual({
    ids: [13, 12, 11],
    kind: 'block',
    name: undefined,
    parentId: 3,
    regionFk: 1,
    uuids: [id(13), id(12), id(11)],
  })
  expect((await read(`${id(11)},${id(13)}`))?.ids).toEqual([11, 13])
})

it('leaves out one that is gone, and answers null when none is there', async () => {
  expect((await read('13,99,11'))?.ids).toEqual([13, 11])
  expect(await read('98,99')).toBeNull()
})

it('answers null for rows of two parents', async () => {
  await db.execute('update blocks set area_fk = 4 where nid = 11')
  expect(await read('13,11')).toBeNull()
})

it('keeps one that left the parent, when read again before the save', async () => {
  await db.execute('update blocks set area_fk = 4 where nid = 11')
  expect((await READ_MOVING.block(db, '13,11', false, true))?.ids).toEqual([13, 11])
})

it('waits while one of them still shows a refused value', async () => {
  await db.execute(
    `insert into areas (id, nid, name, region_fk, type) values ('${id(3)}', 3, 'North', 1, 'sector'), ('${id(4)}', 4, 'South', 1, 'sector')`,
  )
  await db.execute('update blocks set uuid = id')
  await db.execute('update areas set uuid = id')
  await storeMove(db, 'me', { lines: [], moving: { ids: [12], kind: 'block' }, to: 4 })
  await createUploader({ entries: nativeQueueable, send: async () => ({ json: {}, ok: false, status: 409 }) })(db)
  expect(await READ_MOVING.block(db, '13,12', true)).toBeUndefined()
  expect((await READ_MOVING.block(db, '13', true))?.ids).toEqual([13])
})
