/**
 * Each merge's optimistic write against its server handler: one fixture on the throwaway DB, the maintainer's device
 * loaded from it, the merge applied on both, then every synced table the merge touches compared.
 */
import { reachable, sql } from '$lib/db/testDb'
import { areaMergeQueue } from '$lib/entities/area/queue'
import { blockMergeQueue } from '$lib/entities/block/queue'
import { routeMergeQueue } from '$lib/entities/route/queue'
import { useMaintainerRegion } from '$lib/remote/testRegion'
import { afterAll, describe, expect, it } from 'vitest'
import { deviceParity } from './deviceParity.fixture'

const fx = useMaintainerRegion('__device_merges__')
const { both: bothMerge, dbs } = deviceParity(fx, [
  'areas',
  'ascents',
  'blocks',
  'favorites',
  'files',
  'geolocations',
  'routes',
  'routes_to_tags',
  'topo_routes',
  'topos',
])

const one = async (query: Promise<{ id: number }[]>) => (await query)[0].id
const block = (name: string, area: number, order: number) =>
  one(sql`insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values (${name}, ${area}, ${fx.regionId}, ${fx.user.userId}, ${order}) returning id`)
const route = (name: string, blockId: number, chain: number[], extra: { gradeFk?: number } = {}) =>
  one(sql`insert into public.routes (name, block_fk, region_fk, created_by, area_fks, area_ids, grade_fk)
    values (${name}, ${blockId}, ${fx.regionId}, ${fx.user.userId}, ${chain}, ${chain.map((id) => `^${id}$`).join(',')},
            ${extra.gradeFk ?? null}) returning id`)
async function topo(blockId: number, file: string) {
  await sql`insert into public.files (id, region_fk, path, block_fk) values (${file}, ${fx.regionId}, '/x', ${blockId})`
  return one(
    sql`insert into public.topos (region_fk, block_fk, file_fk) values (${fx.regionId}, ${blockId}, ${file}) returning id`,
  )
}
const line = (topoId: number, routeId: number) =>
  sql`insert into public.topo_routes (region_fk, top_type, topo_fk, route_fk, path)
    values (${fx.regionId}, 'start', ${topoId}, ${routeId}, 'M0 0')`

afterAll(async () => {
  if (reachable) {
    for (const table of ['ascents', 'favorites', 'routes_to_tags', 'notifications', 'content_reports'])
      await sql`delete from ${sql('public.' + table)} where region_fk = ${fx.regionId}`
    await sql`update public.routes set merged_into = null where region_fk = ${fx.regionId}`
    await sql`update public.blocks set merged_into = null where region_fk = ${fx.regionId}`
    await sql`update public.areas set merged_into = null where region_fk = ${fx.regionId}`
  }
})

describe.skipIf(!reachable)('a merge on the device and on the server', () => {
  it('merges a route: lines kept once per topo, the off-block line gone, ascents, tags and favorites moved', async () => {
    const sector = await fx.area('__dg_r_sector__', 'sector')
    const [here, there] = [await block('__dg_r_here__', sector, 0), await block('__dg_r_there__', sector, 1)]
    const survivor = await route('__dg_r_keep__', here, [sector], { gradeFk: 11 })
    const source = await route('__dg_r_dupe__', here, [sector])
    const [shared, other] = [await topo(here, '__dg_r_t1__'), await topo(there, '__dg_r_t2__')]
    await line(shared, survivor)
    await line(shared, source)
    await line(other, source)
    await sql`insert into public.ascents (region_fk, created_by, type, grade_fk, route_fk)
      values (${fx.regionId}, ${fx.user.userId}, 'flash', 13, ${source})`
    await sql`insert into public.routes_to_tags (region_fk, route_fk, tag_fk)
      values (${fx.regionId}, ${source}, 'crimpy'), (${fx.regionId}, ${survivor}, 'crimpy'), (${fx.regionId}, ${source}, 'tall')`
    await sql`insert into public.favorites (region_fk, auth_user_fk, user_fk, route_fk)
      values (${fx.regionId}, ${fx.user.authId}, ${fx.user.userId}, ${source})`

    await bothMerge('routes.merge', routeMergeQueue, {
      knownTopoLines: 1,
      sourceId: source,
      survivorId: survivor,
      values: { gradeFk: 12 },
    })
    expect(await dbs.device.getAll('select route_fk from topo_routes where topo_fk = ?', [shared])).toEqual([
      { route_fk: survivor },
    ])
  })

  it('merges a block across sectors: one pin, routes rechained, topos moved, the source sector renumbered', async () => {
    const [north, south] = [await fx.area('__dg_b_north__', 'sector'), await fx.area('__dg_b_south__', 'sector')]
    const survivor = await block('__dg_b_keep__', south, 0)
    const source = await block('__dg_b_dupe__', north, 0)
    await block('__dg_b_after__', north, 1)
    await route('__dg_b_route__', source, [north], { gradeFk: 12 })
    await topo(source, '__dg_b_topo__')
    const pin = await one(sql`insert into public.geolocations (region_fk, block_fk, lat, long)
      values (${fx.regionId}, ${source}, 47, 9) returning id`)
    await sql`update public.blocks set geolocation_fk = ${pin} where id = ${source}`

    await bothMerge('blocks.merge', blockMergeQueue, {
      sourceId: source,
      survivorId: survivor,
      values: { name: 'Ufo' },
    })
  })

  it('merges a sector: blocks after the survivor s, parking and files moved, chains rewritten', async () => {
    const top = await fx.area('__dg_a_top__', 'area')
    const survivor = await fx.area('__dg_a_keep__', 'sector', top)
    const source = await fx.area('__dg_a_dupe__', 'sector', top)
    await block('__dg_a_kept__', survivor, 0)
    await route('__dg_a_route__', await block('__dg_a_moved__', source, 0), [top, source])
    await sql`insert into public.geolocations (region_fk, area_fk, lat, long) values (${fx.regionId}, ${source}, 47, 9)`
    await sql`insert into public.files (id, region_fk, path, area_fk) values ('__dg_a_file__', ${fx.regionId}, '/x', ${source})`

    await bothMerge('areas.merge', areaMergeQueue, { sourceId: source, survivorId: survivor, values: {} })
  })
})
