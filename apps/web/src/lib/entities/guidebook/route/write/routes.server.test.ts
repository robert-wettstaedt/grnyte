/**
 * `routes.update`'s lists, through the mutate endpoint in a real RLS transaction: an edit applies only its own adds and
 * removes, read off its `was`, so an unloaded list and a list changed meanwhile both survive a save.
 */
import { dropGuidebookRegion, reachable, seedUsers, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { pushRefusal, writeClient } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const REGION = '__routes_remote_region__'
const TAG = 'benchmark'
const CLIMBER = 'Ada Erstbegeherin'
const LINKED_CLIMBER = 'Bea Erstbegeherin'

let maintainer: SeedUser
let client: ReturnType<typeof writeClient>
let regionId = 0
let sectorId = 0
let blockId = 0
let routeId = 0
let climberId = 0
let linkedClimberId = 0

beforeAll(async () => {
  if (!reachable) return

  const users = await seedUsers({ maintainer: 'maintainer@grnyte.rocks' })
  maintainer = users.maintainer
  client = writeClient(maintainer.authId)

  // `allowedTags` filters against the vocabulary, so a tag this region lacks would be dropped
  // before the fingerprint disagreed and the test would pass for the wrong reason.
  const [region] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by, settings)
    values (${REGION}, ${maintainer.userId}, ${sql.json({ mapLayers: [], tags: [TAG, 'defined'] } as never)})
    returning id`
  regionId = region.id

  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${regionId}, ${maintainer.userId}, ${maintainer.authId}, 'region_maintainer', true)`

  const [sector] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__routes_remote_sector__', 'sector', ${regionId}, ${maintainer.userId}) returning id`
  sectorId = sector.id

  const [block] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, "order", region_fk, created_by)
    values ('__routes_remote_block__', ${sectorId}, 0, ${regionId}, ${maintainer.userId}) returning id`
  blockId = block.id

  const [climber] = await sql<{ id: number }[]>`
    insert into public.first_ascensionists (region_fk, name) values (${regionId}, ${CLIMBER}) returning id`
  climberId = climber.id

  // The same name, pointing at an account. Each side reads `user_fk` from a different place, so a
  // fingerprint that dropped it would still be self-consistent and refuse every save of this route.
  const [linked] = await sql<{ id: number }[]>`
    insert into public.first_ascensionists (region_fk, name, user_fk)
    values (${regionId}, ${LINKED_CLIMBER}, ${maintainer.userId}) returning id`
  linkedClimberId = linked.id
})

/** Back to one tag and one first ascensionist before each case, so a refusal test cannot pass on
 *  leftovers from the one before it. */
beforeEach(async () => {
  if (!reachable) return

  await sql`delete from public.routes_to_tags where region_fk = ${regionId}`
  await sql`delete from public.routes_to_first_ascensionists where region_fk = ${regionId}`
  await sql`delete from public.events where region_fk = ${regionId}`
  await sql`delete from public.routes where region_fk = ${regionId}`

  const [route] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by, area_fks, area_ids)
    values ('Stale Probe', ${blockId}, ${regionId}, ${maintainer.userId}, ${[sectorId]}, ${`^${sectorId}$`})
    returning id`
  routeId = route.id

  await sql`
    insert into public.routes_to_tags (region_fk, route_fk, tag_fk) values (${regionId}, ${routeId}, ${TAG})`
  await sql`
    insert into public.routes_to_first_ascensionists (region_fk, first_ascensionist_fk, route_fk)
    values (${regionId}, ${climberId}, ${routeId})`
})

afterAll(async () => {
  if (reachable) {
    for (const table of ['routes_to_tags', 'routes_to_first_ascensionists', 'first_ascensionists']) {
      await sql`delete from ${sql(`public.${table}`)} where region_fk = ${regionId}`
    }
    await dropGuidebookRegion(regionId)
  }
  await sql.end()
})

const submit = (data: Record<string, unknown>) => client.push('routes.update', data)

/** The submit a loaded form makes: both lists as they are stored, its `was` the row it loaded. */
const editWith = (
  name: string,
  was: object = { firstAscensionists: [{ name: CLIMBER }], name: 'Stale Probe', tags: [TAG] },
) => ({
  blockId: String(blockId),
  firstAscensionists: [{ name: CLIMBER }],
  id: String(routeId),
  name,
  tags: [TAG],
  was,
})

const storedName = async () =>
  (await sql<{ name: null | string }[]>`select name from public.routes where id = ${routeId}`).at(0)?.name

const storedTags = async () =>
  (
    await sql<{ tagFk: string }[]>`
      select tag_fk as "tagFk" from public.routes_to_tags where route_fk = ${routeId} order by tag_fk`
  ).map((row) => row.tagFk)

const storedClimbers = async () =>
  (
    await sql<{ name: string }[]>`
      select fa.name from public.routes_to_first_ascensionists rfa
      join public.first_ascensionists fa on fa.id = rfa.first_ascensionist_fk
      where rfa.route_fk = ${routeId} order by fa.name`
  ).map((row) => row.name)

describe.skipIf(!reachable)('updateRoute lists', () => {
  it('keeps a first ascensionist with a linked account', async () => {
    await sql`
      insert into public.routes_to_first_ascensionists (region_fk, first_ascensionist_fk, route_fk)
      values (${regionId}, ${linkedClimberId}, ${routeId})`
    const loaded = [{ name: CLIMBER }, { name: LINKED_CLIMBER }]

    await submit({
      ...editWith('Linked Probe', { firstAscensionists: loaded, name: 'Stale Probe', tags: [TAG] }),
      firstAscensionists: loaded,
    })

    expect(await storedName()).toBe('Linked Probe')
    expect(await storedClimbers()).toEqual([CLIMBER, LINKED_CLIMBER])
  })

  it('keeps a tag another admin added while the form was open', async () => {
    await sql`
      insert into public.routes_to_tags (region_fk, route_fk, tag_fk) values (${regionId}, ${routeId}, 'defined')`

    expect(pushRefusal(await submit(editWith('Renamed Probe')))).toEqual({})

    expect(await storedName()).toBe('Renamed Probe')
    expect(await storedTags()).toEqual([TAG, 'defined'])
    expect(await storedClimbers()).toEqual([CLIMBER])
  })

  it('refuses a submit without `was`, writing nothing', async () => {
    const noWas: Record<string, unknown> = editWith('Should Not Land')
    delete noWas.was

    expect(pushRefusal(await submit(noWas)).message).toBeDefined()

    expect(await storedName()).toBe('Stale Probe')
    expect(await storedTags()).toEqual([TAG])
    expect(await storedClimbers()).toEqual([CLIMBER])
  })

  it('keeps both lists when a form that never loaded them posts them empty', async () => {
    const result = await submit({
      ...editWith('Unloaded', { firstAscensionists: [], name: 'Stale Probe', tags: [] }),
      firstAscensionists: [],
      tags: [],
    })

    expect(pushRefusal(result)).toEqual({})
    expect(await storedTags()).toEqual([TAG])
    expect(await storedClimbers()).toEqual([CLIMBER])
  })
})
