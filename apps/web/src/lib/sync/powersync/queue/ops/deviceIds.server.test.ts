/** Areas, blocks and routes sync under their device uuid (`uuid AS id, id AS nid`): reads still key on the serial. */
import { toMapArea } from '$lib/entities/guidebook/area/model/resources.svelte'
import { toMapBlock } from '$lib/entities/guidebook/block/model/resources.svelte'
import { toRouteDetail } from '$lib/entities/guidebook/route/model/mapper'
import { toRouteRow, type SyncedRoute } from '$lib/entities/guidebook/route/model/resources.svelte'
import { appSchema } from '@grnyte/shared/powersync/schema'
import { AREA_MAP_SQL, MAP_SQL, ROUTES_BY_ID_SQL } from '@grnyte/shared/powersync/sql'
import { createEntry, describeRow } from '@grnyte/shared/queue/subject'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'

const AREA = '0b6f3c1e-6a1d-4d9e-9a51-6c2f1f0a7a01'
const BLOCK = '0b6f3c1e-6a1d-4d9e-9a51-6c2f1f0a7a02'
const ROUTE = '0b6f3c1e-6a1d-4d9e-9a51-6c2f1f0a7a03'

let dir: string
let db: PowerSyncDatabase

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-device-ids-'))
  db = new PowerSyncDatabase({
    database: { dbFilename: 'ids.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: appSchema,
  })
  await db.waitForReady()
  await db.execute(
    `insert into areas (id, nid, uuid, name, type, region_fk, geo_paths) values (?, 7, ?, 'Wolfsschlucht', 'sector', 2, '[]')`,
    [AREA, AREA],
  )
  await db.execute(
    `insert into blocks (id, nid, uuid, name, "order", area_fk, region_fk) values (?, 8, ?, 'Cube', 0, 7, 2)`,
    [BLOCK, BLOCK],
  )
  await db.execute(`insert into routes (id, nid, uuid, name, block_fk, region_fk) values (?, 9, ?, 'Karma', 8, 2)`, [
    ROUTE,
    ROUTE,
  ])
})

afterAll(async () => {
  await db?.close()
  rmSync(dir, { force: true, recursive: true })
})

it('reads an area by its serial and carries its uuid', async () => {
  const [area] = (await db.getAll<Parameters<typeof toMapArea>[0]>(AREA_MAP_SQL)).map(toMapArea)
  expect([area.id, area.uuid]).toEqual([7, AREA])
})

it('reads a block by its serial, under its area by serial, and carries its uuid', async () => {
  const [block] = (await db.getAll<Parameters<typeof toMapBlock>[0]>(MAP_SQL)).map(toMapBlock)
  expect([block.id, block.uuid, block.areas.map((area) => area.id)]).toEqual([8, BLOCK, [7]])
})

it('reads a route by its serial, under its block by serial, and carries its uuid', async () => {
  const [route] = (await db.getAll<SyncedRoute>(ROUTES_BY_ID_SQL, ['[9]'])).map((row) => toRouteDetail(toRouteRow(row)))
  expect([route.id, route.uuid, route.blockFk]).toEqual([9, ROUTE, 8])
})

it('keys a refusal by the row nid its page resolves, whether the edit named the serial or the uuid', async () => {
  const [bySerial, byUuid] = [
    await describeRow(db, 'routes', 9, 'edit'),
    await describeRow(db, 'routes', ROUTE, 'edit'),
  ]

  expect(bySerial?.page).toBe('routes:9')
  expect(byUuid?.page).toBe('routes:9')
})

it('hands over a block by its stored name and its place, for the app to word', async () => {
  await db.execute(`insert into blocks (id, nid, name, "order", area_fk, region_fk) values ('b', 10, null, 2, 7, 2)`)

  expect(await describeRow(db, 'blocks', 10, 'edit')).toEqual({
    kind: 'block',
    name: '',
    order: 2,
    page: 'blocks:10',
    what: 'edit',
  })
})

it('names a refused create from its args once its device row is gone', async () => {
  const gone = '0b6f3c1e-6a1d-4d9e-9a51-6c2f1f0a7a09'
  const subject = await createEntry('routes', 'blockId').describe({ blockId: 8, name: 'Orphan', uuid: gone }, db)

  expect(subject).toMatchObject({ kind: 'route', name: 'Orphan', what: 'create' })
})
