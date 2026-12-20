import { survivorAnswers } from '$lib/entities/guidebook/merge/model/answers.fixture'
import { offBlockLinesFingerprint } from '$lib/entities/guidebook/topo/editor/fingerprint'
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { pushRefusal, writeClient } from '$lib/infra/remote/harness/testHarness'
import { useMaintainerRegion } from '$lib/infra/remote/harness/testRegion'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// `routes.merge` through the mutator: what the survivor ends with, what refuses, and what other people keep.
const fx = useMaintainerRegion('__route_merge_region__')
// The same maintainer's second region, for a survivor they may edit that the gate still refuses.
const away = useMaintainerRegion('__route_merge_away__')
let climber: SeedUser
const at = { block: 0, otherBlock: 0 }

beforeAll(async () => {
  if (!reachable) return
  climber = await createThrowawayUser('route_merge')
  await sql`insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${fx.regionId}, ${climber.userId}, ${climber.authId}, 'region_user', true)`
  const [sector] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__route_merge_sector__', 'sector', ${fx.regionId}, ${fx.user.userId}) returning id`
  const [a, b] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values ('__route_merge_a__', ${sector.id}, ${fx.regionId}, ${fx.user.userId}, 0),
           ('__route_merge_b__', ${sector.id}, ${fx.regionId}, ${fx.user.userId}, 1) returning id`
  Object.assign(at, { block: a.id, otherBlock: b.id })
})

afterAll(async () => {
  if (!reachable) return
  await sql`delete from public.notifications where region_fk = ${fx.regionId}`
  await sql`delete from public.content_reports where region_fk = ${fx.regionId}`
  await sql`delete from public.favorites where region_fk = ${fx.regionId}`
  await sql`delete from public.ascents where region_fk = ${fx.regionId}`
  await sql`delete from public.routes_to_tags where region_fk = ${fx.regionId}`
  await sql`delete from public.routes_to_first_ascensionists where region_fk = ${fx.regionId}`
  await sql`delete from public.first_ascensionists where region_fk = ${fx.regionId}`
  await sql`update public.routes set external_resources_fk = null where region_fk = ${fx.regionId}`
  await sql`delete from public.route_external_resources where region_fk = ${fx.regionId}`
  await sql`update public.routes set merged_into = null, created_by = ${fx.user.userId} where region_fk = ${fx.regionId}`
  await sql`delete from public.region_members where user_fk = ${climber.userId}`
  await dropThrowawayUser(climber)
})

/** A merge as the sheet sends it: every conflict answered, the survivor's value unless `values` picks one. */
async function merge(
  sourceId: number,
  survivorId: number,
  values: Record<string, unknown> = {},
  client = fx.client,
  topoLines = NO_LINES,
) {
  const rows = await sql<Record<string, unknown>[]>`
    select id, name, description, grade_fk as "gradeFk", rating, first_ascent_year as "firstAscentYear"
    from public.routes where id in (${sourceId}, ${survivorId})`
  const asked = Object.fromEntries(survivorAnswers(rows, survivorId, sourceId, FIELDS))
  return client.push('routes.merge', { sourceId, survivorId, topoLines, values: { ...asked, ...values }, was: {} })
}

async function route(name: string, extra: { blockId?: number; description?: string; gradeFk?: number } = {}) {
  const [row] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by, grade_fk, description)
    values (${name}, ${extra.blockId ?? at.block}, ${fx.regionId}, ${fx.user.userId}, ${extra.gradeFk ?? null},
            ${extra.description ?? null}) returning id`
  return row.id
}

const NO_LINES = offBlockLinesFingerprint([])
const FIELDS = ['description', 'firstAscentYear', 'gradeFk', 'name', 'rating']

const one = async <T>(query: Promise<T[]>) => (await query)[0]

describe.skipIf(!reachable)('routes.merge', () => {
  it('fills what the survivor lacks, keeps the chosen value and retires the source', async () => {
    const survivor = await route('__rm_keep__', { gradeFk: 11 })
    const source = await route('__rm_dupe__', { description: 'Crimps', gradeFk: 12 })

    const result = await merge(source, survivor, { gradeFk: 12 })

    expect(result.error).toBeUndefined()
    expect(await one(sql`select grade_fk as "gradeFk", description from public.routes where id = ${survivor}`)).toEqual(
      {
        description: 'Crimps',
        gradeFk: 12,
      },
    )
    expect(
      await one(
        sql`select deleted_at is not null as gone, merged_into as "mergedInto" from public.routes where id = ${source}`,
      ),
    ).toEqual({ gone: true, mergedInto: survivor })
  })

  it('refuses a survivor in another region, and the route itself', async () => {
    const source = await route('__rm_gate_dupe__')
    const sector = await away.area('__rm_gate_sector__', 'sector')
    const [{ id: other }] = await sql<{ id: number }[]>`
      with b as (insert into public.blocks (name, area_fk, region_fk, created_by, "order")
                 values ('__rm_gate_block__', ${sector}, ${away.regionId}, ${away.user.userId}, 0) returning id)
      insert into public.routes (name, block_fk, region_fk, created_by)
      select '__rm_gate_keep__', id, ${away.regionId}, ${away.user.userId} from b returning id`

    expect(pushRefusal(await merge(source, other)).message).toBe('form_noPermission')
    expect(pushRefusal(await merge(source, source)).message).toBe('form_noPermission')
  })

  it('refuses a field outside the allowlist', async () => {
    const survivor = await route('__rm_strict_keep__')
    const source = await route('__rm_strict_dupe__')

    expect((await merge(source, survivor, { regionFk: 1 })).error).toBe('app')
    expect(await one(sql`select deleted_at from public.routes where id = ${source}`)).toEqual({ deleted_at: null })
  })

  it('lets only one of two crossing merges through', async () => {
    const a = await route('__rm_cross_a__')
    const b = await route('__rm_cross_b__')
    const other = writeClient(fx.user.authId)
    const results = await Promise.all([merge(a, b), merge(b, a, {}, other)])
    expect(results.filter((result) => result.error == null)).toHaveLength(1)
    const live = await sql`select id from public.routes where id in ${sql([a, b])} and deleted_at is null`
    expect(live).toHaveLength(1)
  })

  it('moves other people’s ascents and keeps one of each shared attachment', async () => {
    const survivor = await route('__rm_attach_keep__')
    const source = await route('__rm_attach_dupe__')
    await sql`insert into public.ascents (region_fk, created_by, type, route_fk) values (${fx.regionId}, ${climber.userId}, 'flash', ${source})`
    await sql`insert into public.routes_to_tags (region_fk, route_fk, tag_fk)
      values (${fx.regionId}, ${survivor}, 'SD'), (${fx.regionId}, ${source}, 'SD'), (${fx.regionId}, ${source}, 'highball')`
    const [fa] = await sql<{ id: number }[]>`
      insert into public.first_ascensionists (region_fk, name) values (${fx.regionId}, '__rm_fa__') returning id`
    await sql`insert into public.routes_to_first_ascensionists (region_fk, route_fk, first_ascensionist_fk)
      values (${fx.regionId}, ${survivor}, ${fa.id}), (${fx.regionId}, ${source}, ${fa.id})`
    await sql`insert into public.favorites (region_fk, user_fk, auth_user_fk, route_fk)
      values (${fx.regionId}, ${climber.userId}, ${climber.authId}, ${survivor}),
             (${fx.regionId}, ${climber.userId}, ${climber.authId}, ${source}),
             (${fx.regionId}, ${fx.user.userId}, ${fx.user.authId}, ${source})`
    await sql`insert into public.events (region_fk, verb, route_fk, actor_fk) values (${fx.regionId}, 'add', ${source}, ${fx.user.userId})`

    expect((await merge(source, survivor)).error).toBeUndefined()

    expect(
      await sql`select 1 from public.ascents where route_fk = ${survivor} and created_by = ${climber.userId}`,
    ).toHaveLength(1)
    const tags = await sql<
      { tag: string }[]
    >`select tag_fk as tag from public.routes_to_tags where route_fk = ${survivor} order by 1`
    expect(tags.map((row) => row.tag).sort()).toEqual(['SD', 'highball'].sort())
    expect(await sql`select 1 from public.routes_to_first_ascensionists where route_fk = ${survivor}`).toHaveLength(1)
    expect(
      await sql`select 1 from public.favorites where user_fk = ${climber.userId} and route_fk = ${survivor}`,
    ).toHaveLength(1)
    expect(
      await sql`select 1 from public.favorites where user_fk = ${fx.user.userId} and route_fk = ${survivor}`,
    ).toHaveLength(1)
    expect(await sql`select 1 from public.events where route_fk = ${source}`).toHaveLength(0)
  })

  it('leaves the source’s creation and edits, change rows included, with the source', async () => {
    const survivor = await route('__rm_born_keep__')
    const source = await route('__rm_born_dupe__')
    const own = await sql<{ id: number }[]>`insert into public.events (region_fk, verb, route_fk, actor_fk)
      values (${fx.regionId}, 'create', ${source}, ${fx.user.userId}), (${fx.regionId}, 'update', ${source}, ${fx.user.userId})
      returning id`
    for (const event of own) {
      await sql`insert into public.changes (region_fk, event_fk, column_name, new_value, route_fk)
        values (${fx.regionId}, ${event.id}, 'name', '__rm_born_dupe__', ${source})`
    }

    expect((await merge(source, survivor)).error).toBeUndefined()

    const ids = own.map((event) => event.id)
    expect(await sql`select 1 from public.events where id in ${sql(ids)} and route_fk = ${source}`).toHaveLength(2)
    expect(await sql`select 1 from public.changes where event_fk in ${sql(ids)} and route_fk = ${source}`).toHaveLength(
      2,
    )
  })

  it('keeps the survivor’s line on a shared topo and drops the source’s lines on another block', async () => {
    const survivor = await route('__rm_topo_keep__')
    const source = await route('__rm_topo_dupe__', { blockId: at.otherBlock })
    const topoOn = async (blockId: number, key: string) => {
      await sql`insert into public.files (id, region_fk, path, block_fk) values (${key}, ${fx.regionId}, '/x', ${blockId})`
      return (
        await one(sql<{ id: number }[]>`
        insert into public.topos (region_fk, block_fk, file_fk) values (${fx.regionId}, ${blockId}, ${key}) returning id`)
      ).id
    }
    const shared = await topoOn(at.block, `__rm_topo_a_${survivor}__`)
    const elsewhere = await topoOn(at.otherBlock, `__rm_topo_b_${source}__`)
    await sql`insert into public.topo_routes (region_fk, top_type, topo_fk, route_fk)
      values (${fx.regionId}, 'start', ${shared}, ${survivor}), (${fx.regionId}, 'sit', ${shared}, ${source}),
             (${fx.regionId}, 'start', ${elsewhere}, ${source})`

    // The confirmation showed none: a line drawn since is refused, not deleted unasked.
    expect((await merge(source, survivor)).error).toBe('app')
    const shown = await sql<{ path: string; route: string; topoId: number }[]>`
      select tr.path, r.uuid as route, tr.topo_fk as "topoId" from public.topo_routes tr
      join public.routes r on r.id = tr.route_fk where tr.topo_fk = ${elsewhere}`
    expect((await merge(source, survivor, {}, fx.client, offBlockLinesFingerprint(shown))).error).toBeUndefined()

    const lines = await sql<{ topoFk: number; topType: string }[]>`
      select topo_fk as "topoFk", top_type as "topType" from public.topo_routes where route_fk in ${sql([source, survivor])}`
    expect(lines).toEqual([{ topoFk: shared, topType: 'start' }])
  })

  it('refuses a source line redrawn since the confirmation', async () => {
    const survivor = await route('__rm_fp_keep__')
    const source = await route('__rm_fp_moved__', { blockId: at.otherBlock })
    const key = `__rm_fp_${source}__`
    await sql`insert into public.files (id, region_fk, path, block_fk) values (${key}, ${fx.regionId}, '/x', ${at.otherBlock})`
    const topo = await one(sql<{ id: number }[]>`
      insert into public.topos (region_fk, block_fk, file_fk) values (${fx.regionId}, ${at.otherBlock}, ${key}) returning id`)
    await sql`insert into public.topo_routes (region_fk, top_type, topo_fk, route_fk, path)
      values (${fx.regionId}, 'start', ${topo.id}, ${source}, 'M0 0')`
    const [{ uuid }] = await sql<{ uuid: string }[]>`select uuid from public.routes where id = ${source}`
    const topoLines = offBlockLinesFingerprint([{ path: 'M0 0', route: uuid, topoId: topo.id }])
    await sql`update public.topo_routes set path = 'M9 9' where route_fk = ${source}`

    const result = await fx.client.push('routes.merge', {
      sourceId: source,
      survivorId: survivor,
      topoLines,
      values: { name: '__rm_fp_keep__' },
      was: {},
    })

    expect(JSON.parse(result.message ?? '{}')).toMatchObject({ message: 'merges_topoLinesChanged' })
    await sql`update public.topo_routes set path = 'M0 0' where route_fk = ${source}`
    const applied = await fx.client.push('routes.merge', {
      sourceId: source,
      survivorId: survivor,
      topoLines,
      values: { name: '__rm_fp_keep__' },
      was: {},
    })
    expect(applied.error).toBeUndefined()
  })

  it('takes over the source’s external links only when the survivor has none', async () => {
    const survivor = await route('__rm_ext_keep__')
    const source = await route('__rm_ext_dupe__')
    const [links] = await sql<{ id: number }[]>`
      insert into public.route_external_resources (region_fk, route_fk) values (${fx.regionId}, ${source}) returning id`
    await sql`update public.routes set external_resources_fk = ${links.id} where id = ${source}`

    await merge(source, survivor)

    expect(await one(sql`select external_resources_fk as fk from public.routes where id = ${survivor}`)).toEqual({
      fk: links.id,
    })
  })

  it('closes a reporter’s second report the way any report closes', async () => {
    const survivor = await route('__rm_report_keep__')
    const source = await route('__rm_report_dupe__')
    await sql`insert into public.content_reports (region_fk, reporter_fk, object_type, object_id, ground)
      values (${fx.regionId}, ${climber.userId}, 'route', ${String(survivor)}, 'spam'),
             (${fx.regionId}, ${climber.userId}, 'route', ${String(source)}, 'spam')`

    expect((await merge(source, survivor)).error).toBeUndefined()

    expect(await sql`select 1 from public.content_reports where reporter_fk = ${climber.userId}`).toHaveLength(1)
    await expect
      .poll(
        async () =>
          (
            await sql`select 1 from public.notifications where user_fk = ${climber.userId} and source_type = 'report_closed'`
          ).length,
      )
      .toBe(1)
  })

  it('records the merge on the survivor and refolds its community grade', async () => {
    // Same name on both: the usual duplicate, and still a change worth a history entry.
    const survivor = await route('__rm_event_same__', { description: 'Crimps' })
    const source = await route('__rm_event_same__', { description: 'Slopers' })
    await sql`insert into public.ascents (region_fk, created_by, type, route_fk, grade_fk)
      values (${fx.regionId}, ${climber.userId}, 'redpoint', ${source}, 14)`

    await merge(source, survivor, { description: 'Slopers' })

    // The picked description is part of the same entry, so the history shows what the merge changed.
    const changes = await sql`
      select c.column_name as "column", c.old_value as "oldValue", c.new_value as "newValue" from public.changes c
      join public.events e on e.id = c.event_fk where e.route_fk = ${survivor} order by c.column_name`
    expect(changes).toEqual([
      { column: 'description', newValue: 'Slopers', oldValue: 'Crimps' },
      { column: 'mergedFrom', newValue: '__rm_event_same__', oldValue: null },
    ])
    expect(await one(sql`select user_grade_fk as "userGradeFk" from public.routes where id = ${survivor}`)).toEqual({
      userGradeFk: 14,
    })
  })

  describe('sent from a device queue', () => {
    const uuidOf = async (id: number) =>
      (await one(sql<{ uuid: string }[]>`select uuid from public.routes where id = ${id}`)).uuid
    const events = (id: number) => sql`select 1 from public.events where route_fk = ${id} and verb = 'update'`

    it('names both routes by uuid', async () => {
      const survivor = await route('__rm_q_keep__')
      const source = await route('__rm_q_dupe__')

      const result = await fx.client.push('routes.merge', {
        sourceId: await uuidOf(source),
        survivorId: await uuidOf(survivor),
        topoLines: NO_LINES,
        values: { name: '__rm_q_keep__' },
        was: {},
      })

      expect(result.error).toBeUndefined()
      expect(await one(sql`select merged_into as "mergedInto" from public.routes where id = ${source}`)).toEqual({
        mergedInto: survivor,
      })
    })

    it('refuses a source field that became a conflict after it was queued, and applies once answered', async () => {
      const survivor = await route('__rm_nc_keep__', { description: 'Ours' })
      const source = await route('__rm_nc_dupe__', { description: 'Theirs' })
      const push = (values: object) =>
        fx.client.push('routes.merge', { sourceId: source, survivorId: survivor, topoLines: NO_LINES, values, was: {} })

      const refused = await push({ name: '__rm_nc_keep__' })
      expect(pushRefusal(refused).message).toBe('queued_fieldChanged')
      expect(refused.details).toMatchObject({ field: 'description' })
      expect((await push({ description: 'Ours', name: '__rm_nc_keep__' })).error).toBeUndefined()
    })

    it('refuses a survivor field changed since the device saw it, and applies over a kept one changed', async () => {
      const survivor = await route('__rm_q_was_keep__', { description: 'Old', gradeFk: 11 })
      const source = await route('__rm_q_was_dupe__', { gradeFk: 12 })
      await sql`update public.routes set description = 'Newer', grade_fk = 13 where id = ${survivor}`
      const push = (was: Record<string, unknown>) =>
        fx.client.push('routes.merge', {
          sourceId: source,
          survivorId: survivor,
          topoLines: NO_LINES,
          // The names differ, so the device asked about them too.
          values: { gradeFk: 12, name: '__rm_q_was_keep__' },
          was,
        })

      const refused = await push({ gradeFk: 11 })
      expect(pushRefusal(refused).message).toBe('queued_fieldChanged')
      expect(refused.details).toMatchObject({ field: 'gradeFk' })
      expect(await one(sql`select deleted_at from public.routes where id = ${source}`)).toEqual({ deleted_at: null })

      expect((await push({ gradeFk: 13 })).error).toBeUndefined()
    })

    it('answers a merge sent again applied, once, and after the survivor was merged on', async () => {
      const survivor = await route('__rm_q_twice_keep__')
      const source = await route('__rm_q_twice_dupe__')
      const later = await route('__rm_q_twice_later__')
      await merge(source, survivor)

      expect((await merge(source, survivor)).error).toBeUndefined()
      expect(await events(survivor)).toHaveLength(1)
      await merge(survivor, later)
      expect((await merge(source, survivor)).error).toBeUndefined()
    })

    it('refuses a source merged elsewhere, and a caller who may not delete it', async () => {
      const survivor = await route('__rm_q_else_keep__')
      const elsewhere = await route('__rm_q_else_other__')
      const source = await route('__rm_q_else_dupe__')
      await merge(source, elsewhere)

      expect(pushRefusal(await merge(source, survivor)).message).toBe('routes_notFound')
      const theirs = await route('__rm_q_else_theirs__')
      await sql`update public.routes set created_by = ${climber.userId}, deleted_at = now(), merged_into = ${elsewhere}
        where id = ${theirs}`
      expect(pushRefusal(await merge(theirs, elsewhere)).message).toBe('form_noPermission')
    })
  })
})
