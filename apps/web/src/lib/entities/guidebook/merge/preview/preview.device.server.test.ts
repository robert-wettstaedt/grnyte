import { mergeTopoLines } from '$lib/entities/guidebook/route/model/offBlockLines'
import { offBlockLinesFingerprint, type OffBlockLine } from '$lib/entities/guidebook/topo/editor/fingerprint'
/**
 * The merge confirmation counted on the device against the server's `mergePreview`: one fixture on the throwaway DB,
 * what its maintainer holds loaded into a Node PowerSync database, both asked about the same merges.
 */
import { reachable, sql } from '$lib/infra/db/connection/testDb'
import { asRequest } from '$lib/infra/remote/harness/testHarness'
import { useMaintainerRegion } from '$lib/infra/remote/harness/testRegion'
import { loadDevice } from '$lib/sync/powersync/streams/evaluate.server'
import { appSchema } from '@grnyte/shared/powersync/schema'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mergePreview } from '../../../merge/merge.remote'
import type { MergeKind } from '../model/sides'
import { devicePreview } from './preview'

const fx = useMaintainerRegion('__merge_preview_device__')
let dir: string
let db: PowerSyncDatabase
const ids = { block: 0, keepBlock: 0, keepRoute: 0, keepSector: 0, route: 0, sector: 0 }

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-merge-preview-'))
  db = new PowerSyncDatabase({
    database: { dbFilename: 'preview.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: appSchema,
  })
  await db.waitForReady()
  if (!reachable) return
  const { regionId: region, user } = fx
  const [sector, keepSector, sub] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__mpd_sector__', 'sector', ${region}, ${user.userId}), ('__mpd_keep__', 'sector', ${region}, ${user.userId}),
           ('__mpd_sub__', 'area', ${region}, ${user.userId}) returning id`
  await sql`update public.areas set parent_fk = ${sector.id} where id = ${sub.id}`
  const [block, keepBlock] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values ('__mpd_source__', ${sector.id}, ${region}, ${user.userId}, 0),
           ('__mpd_keep__', ${keepSector.id}, ${region}, ${user.userId}, 0) returning id`
  const [route, other, keepRoute] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by)
    values ('__mpd_a__', ${block.id}, ${region}, ${user.userId}), ('__mpd_b__', ${block.id}, ${region}, ${user.userId}),
           ('__mpd_keep__', ${keepBlock.id}, ${region}, ${user.userId}) returning id`
  await sql`insert into public.ascents (region_fk, created_by, type, route_fk)
    values (${region}, ${user.userId}, 'flash', ${route.id}), (${region}, ${user.userId}, 'redpoint', ${route.id}),
           (${region}, ${user.userId}, 'flash', ${other.id})`
  await sql`insert into public.ascents (region_fk, created_by, type, route_fk, deleted_at)
    values (${region}, ${user.userId}, 'attempt', ${other.id}, now())`
  await sql`insert into public.files (id, region_fk, path, block_fk, route_fk, area_fk)
    values ('__mpd_topo__', ${region}, '/1', ${block.id}, null, null), ('__mpd_photo__', ${region}, '/2', ${block.id}, null, null),
           ('__mpd_route_photo__', ${region}, '/3', null, ${route.id}, null), ('__mpd_area_photo__', ${region}, '/4', null, null, ${sector.id})`
  const [topo] = await sql<{ id: number }[]>`
    insert into public.topos (region_fk, block_fk, file_fk) values (${region}, ${block.id}, '__mpd_topo__') returning id`
  await sql`insert into public.topo_routes (region_fk, top_type, topo_fk, route_fk, path)
    values (${region}, 'start', ${topo.id}, ${route.id}, 'M0 0'), (${region}, 'sit', ${topo.id}, ${other.id}, 'M1 1')`
  Object.assign(ids, { block: block.id, keepBlock: keepBlock.id, keepRoute: keepRoute.id, keepSector: keepSector.id })
  Object.assign(ids, { route: route.id, sector: sector.id })
  await loadDevice(db, user.authId, (table) => sql`select * from ${sql('public.' + table)}`)
})

afterAll(async () => {
  await db.close()
  rmSync(dir, { force: true, recursive: true })
  if (!reachable) return
  await sql`delete from public.ascents where region_fk = ${fx.regionId}`
})

describe.skipIf(!reachable)('devicePreview', () => {
  const merges: [MergeKind, () => [number, number]][] = [
    ['areas', () => [ids.sector, ids.keepSector]],
    ['blocks', () => [ids.block, ids.keepBlock]],
    ['routes', () => [ids.route, ids.keepRoute]],
  ]

  it.each(merges)('counts a merge of %s as the server does', async (kind, pair) => {
    const [sourceId, survivorId] = pair()
    const server = await asRequest(fx.user.authId, () => mergePreview({ kind, sourceId, survivorId }))

    expect(server.ascents + server.photos + server.topos + server.children + server.topoLinesRemoved).toBeGreaterThan(0)
    expect(await devicePreview(db, { kind, sourceId, survivorId })).toEqual(server)
  })

  it('fingerprints the lines a route merge removes as the server does', async () => {
    const lines = await sql<OffBlockLine[]>`
      select tr.topo_fk::int as "topoId", r.uuid as route, tr.path from public.topo_routes tr
      join public.routes r on r.id = tr.route_fk where tr.route_fk = ${ids.route}`

    expect(await mergeTopoLines(db, ids.route, ids.keepRoute)).toBe(offBlockLinesFingerprint(lines))
  })
})
