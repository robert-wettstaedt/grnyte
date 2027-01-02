import { blockMergeQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { createUploader, enqueue } from '@grnyte/shared/queue/queue'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import { readRefusals } from '@grnyte/shared/queue/refusals'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { storeMove } from '../../move/device/save'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { refusedPlace } from './refusedPlace'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const BLOCKS = `insert or replace into blocks (id, uuid, nid, name, area_fk, region_fk, "order") values
      ('${id(12)}', '${id(12)}', 12, 'First', 3, 1, 0), ('${id(14)}', '${id(14)}', 14, 'Other', 4, 1, 0)`

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into areas (id, uuid, nid, name, parent_fk, region_fk, type) values
      ('${id(1)}', '${id(1)}', 1, 'Valley', null, 1, 'area'), ('${id(2)}', '${id(2)}', 2, 'Side valley', 1, 1, 'area'),
      ('${id(3)}', '${id(3)}', 3, 'North', 1, 1, 'sector'), ('${id(4)}', '${id(4)}', 4, 'South', 1, 1, 'sector')`,
    BLOCKS,
    `insert into routes (id, uuid, nid, name, block_fk, region_fk) values ('${id(21)}', '${id(21)}', 21, 'Line', 12, 1)`,
  ]))
})
afterEach(() => remove())

/** What the notice shows once the server has refused all that is queued. */
const refused = async () => {
  await createUploader({
    entries: nativeQueueable,
    send: async () => ({ json: { message: 'Nope.' }, ok: false, status: 409 }),
  })(db)
  const [refusal] = await readRefusals(db, nativeQueueable)
  return refusal
}

it.each([
  ['area', 2, null, 'area-2'],
  ['area', 4, null, 'area-4'],
  ['block', 12, 4, 'block-12'],
  ['route', 21, 14, 'route-21'],
] as const)('a refused move of the %s %i names its place by number', async (kind, moved, to, key) => {
  await storeMove(db, 'me', { lines: [], moving: { ids: [moved], kind }, to })
  expect(refusedPlace(await refused())).toBe(key)
})

it('a refused merge names the place that was to go', async () => {
  const args = { sourceId: id(12), survivorId: id(14), values: {}, was: {} }
  await enqueue(db, 'blocks.merge', blockMergeQueue, args, 'me')
  expect(refusedPlace(await refused())).toBeUndefined()
  // The device had taken it away, and the next sync brings it back.
  await db.execute(BLOCKS)
  const [refusal] = await readRefusals(db, nativeQueueable)
  expect(refusedPlace(refusal)).toBe('block-12')
})

it('names none once the place is gone, and none for another write', async () => {
  await storeMove(db, 'me', { lines: [], moving: { ids: [12], kind: 'block' }, to: 4 })
  const refusal = await refused()
  expect(refusedPlace({ ...refusal, href: undefined })).toBeUndefined()
  expect(refusedPlace({ ...refusal, name: 'blocks.update' })).toBeUndefined()
})
