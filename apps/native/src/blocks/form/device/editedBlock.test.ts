import { blockQueue } from '@grnyte/shared/entities/guidebook/block/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { readEditedBlock } from './editedBlock'

const ARCH = '0e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'
const UNNAMED = '1e6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d75'

let db: PowerSyncDatabase
let remove: () => Promise<void>

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase())
  await db.execute(
    `insert into blocks (id, nid, name, description, area_fk, region_fk, "order") values
      (?, 7, 'The Arch', 'Bad landing', 3, 1, 0), (?, -3, null, null, 3, 2, 1)`,
    [ARCH, UNNAMED],
  )
})

afterEach(() => remove())

it('finds a block by its number and by its uuid', async () => {
  const arch = { description: 'Bad landing', name: 'The Arch', regionFk: 1 }

  expect(await readEditedBlock(db, '7', true)).toMatchObject(arch)
  expect(await readEditedBlock(db, ARCH, true)).toMatchObject(arch)
})

it('reads a block without a name as an empty one, not as its number', async () => {
  expect(await readEditedBlock(db, UNNAMED, true)).toMatchObject({ description: '', name: '', regionFk: 2 })
})

it('answers null for a block that is not on the device', async () => {
  expect(await readEditedBlock(db, '8', true)).toBeNull()
})

it("waits for the server's copy while the row holds a value that is no longer queued, but not offline", async () => {
  await db.execute('update blocks set pending = 1 where nid = 7')

  expect(await readEditedBlock(db, '7', true)).toBeUndefined()
  expect(await readEditedBlock(db, '7', false)).toMatchObject({ name: 'The Arch' })
})

it('does not wait while an edit of it is queued', async () => {
  await enqueue(
    db,
    'blocks.update',
    blockQueue,
    { areaId: '3', id: '7', name: 'Arch', was: { name: 'The Arch' } },
    'account',
  )

  expect(await readEditedBlock(db, ARCH, true)).toMatchObject({ name: 'Arch' })
})
