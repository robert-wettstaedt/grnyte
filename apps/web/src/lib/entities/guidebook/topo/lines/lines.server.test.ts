/**
 * `topos.saveLines` through the mutate endpoint in a real RLS transaction: one change per route, each off its `was`.
 * Two writers on one photo are enough to conflict; no sync lag needed.
 */
import { dropGuidebookRegion, reachable, seedRegion, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { pushRefusal, writeClient } from '$lib/infra/remote/harness/testHarness'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { NON_CANONICAL_PATH } from './lines.fixture'

const REGION = '__topo_lines_region__'
const PATH_ONE = 'M0.1,0.9 L0.2,0.1'
const PATH_TWO = 'M0.5,0.9 L0.6,0.1'

let maintainer: SeedUser
let client: ReturnType<typeof writeClient>
/** The second writer of a race: one client's pushes serialise on its own bookkeeping row. */
let rival: ReturnType<typeof writeClient>
let regionId = 0
let blockId = 0
let topoId = 0
let routeOne = 0
let routeTwo = 0
let routeGone = 0
let routeBare = 0
let routeBlank = 0

beforeAll(async () => {
  if (!reachable) return

  const seeded = await seedRegion(REGION)
  maintainer = seeded.user
  client = writeClient(maintainer.authId)
  rival = writeClient(maintainer.authId)
  regionId = seeded.regionId

  const [area] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__topo_lines_area__', 'sector', ${regionId}, ${maintainer.userId}) returning id`
  const [block] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, "order", region_fk, created_by)
    values ('__topo_lines_block__', ${area.id}, 0, ${regionId}, ${maintainer.userId}) returning id`
  blockId = block.id

  const [file] = await sql<{ id: string }[]>`
    insert into public.files (id, path, region_fk, created_by, block_fk)
    values (gen_random_uuid()::text, '/topos/lines.jpg', ${regionId}, ${maintainer.userId}, ${blockId})
    returning id`
  const [topo] = await sql<{ id: number }[]>`
    insert into public.topos (region_fk, block_fk, file_fk, "order")
    values (${regionId}, ${blockId}, ${file.id}, 0) returning id`
  topoId = topo.id

  // Both live and both on this block: `saveTopoLines` refuses a routeFk that is neither.
  for (const name of ['__topo_lines_one__', '__topo_lines_two__']) {
    const [route] = await sql<{ id: number }[]>`
      insert into public.routes (name, block_fk, region_fk, created_by)
      values (${name}, ${blockId}, ${regionId}, ${maintainer.userId}) returning id`
    if (routeOne === 0) routeOne = route.id
    else routeTwo = route.id
  }

  // Live, and the two this photo never drew: they carry the undrawable rows below.
  for (const name of ['__topo_lines_bare__', '__topo_lines_blank__']) {
    const [route] = await sql<{ id: number }[]>`
      insert into public.routes (name, block_fk, region_fk, created_by)
      values (${name}, ${blockId}, ${regionId}, ${maintainer.userId}) returning id`
    if (routeBare === 0) routeBare = route.id
    else routeBlank = route.id
  }

  // On the block but soft-deleted, so the editor never loads it and its line is invisible there.
  const [gone] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by, deleted_at)
    values ('__topo_lines_gone__', ${blockId}, ${regionId}, ${maintainer.userId}, now()) returning id`
  routeGone = gone.id
})

/** Back to two drawn lines before each case, so a refusal cannot pass on the previous one's state. */
beforeEach(async () => {
  if (!reachable) return

  await sql`delete from public.topo_routes where topo_fk = ${topoId}`
  await sql`delete from public.events where region_fk = ${regionId}`
  await sql`
    insert into public.topo_routes (region_fk, topo_fk, route_fk, path, top_type) values
      (${regionId}, ${topoId}, ${routeOne}, ${PATH_ONE}, 'top'),
      (${regionId}, ${topoId}, ${routeTwo}, ${PATH_TWO}, 'top')`
})

afterAll(async () => {
  if (reachable) {
    await dropGuidebookRegion(regionId)
  }
  await sql.end()
})

type Change = { line: Line | null; routeFk: number | string; was: Line | null }
type Line = { path: string; topType?: 'top' | 'topout' }

const value = (line: Line | null) => line && { topType: 'top' as const, ...line }
const push = (changes: Change[], by = client) =>
  by.push('topos.saveLines', {
    changes: changes.map((change) => ({ ...change, line: value(change.line), was: value(change.was) })),
    topoId,
  })

/** 'ok', 'conflict', or the refusal's own message: anything else would pass a test for the wrong reason. */
async function save(changes: Change[], by = client): Promise<string> {
  const result = await push(changes, by)
  if (result.error == null) return 'ok'
  const { message } = pushRefusal(result)
  return message === 'queued_fieldChanged' && (result.details as { field?: string })?.field === 'lines'
    ? 'conflict'
    : String(message)
}

const pathFor = async (routeFk: number) =>
  (
    await sql<{ path: null | string }[]>`
    select path from public.topo_routes where topo_fk = ${topoId} and route_fk = ${routeFk}`
  ).at(0)?.path

const lineEvents = async () =>
  (
    await sql<{ count: number }[]>`
      select count(*)::int as count from public.changes c join public.events e on e.id = c.event_fk
      where e.region_fk = ${regionId} and c.column_name = 'topo'`
  )[0].count

const PATH_MOVED = 'M0.15,0.9 L0.25,0.1'
const PATH_THEIRS = 'M0.3,0.9 L0.4,0.1'

describe.skipIf(!reachable)('saveTopoLines, one change per route', () => {
  it('redraws a line off its `was` and leaves the routes it does not name', async () => {
    expect(await save([{ line: { path: PATH_MOVED }, routeFk: routeOne, was: { path: PATH_ONE } }])).toBe('ok')

    expect(await pathFor(routeOne)).toBe(PATH_MOVED)
    expect(await pathFor(routeTwo)).toBe(PATH_TWO)
  })

  it("keeps another member's line for a different route on the same photo", async () => {
    await sql`update public.topo_routes set path = ${PATH_THEIRS} where topo_fk = ${topoId} and route_fk = ${routeTwo}`

    expect(await save([{ line: { path: PATH_MOVED }, routeFk: routeOne, was: { path: PATH_ONE } }])).toBe('ok')
    expect(await pathFor(routeTwo)).toBe(PATH_THEIRS)
  })

  it('refuses a route someone redrew meanwhile, naming who and when, before any write', async () => {
    expect(await save([{ line: { path: PATH_THEIRS }, routeFk: routeOne, was: { path: PATH_ONE } }], rival)).toBe('ok')
    const [{ at }] = await sql<{ at: Date }[]>`
      select created_at as at from public.events where region_fk = ${regionId} order by id desc limit 1`

    const result = await push([
      { line: { path: PATH_MOVED }, routeFk: routeOne, was: { path: PATH_ONE } },
      { line: null, routeFk: routeTwo, was: { path: PATH_TWO } },
    ])

    expect(result.details).toEqual({
      conflicts: [{ at: at.toISOString(), by: maintainer.userId, field: 'lines', line: routeOne }],
      field: 'lines',
    })
    expect(await pathFor(routeOne)).toBe(PATH_THEIRS)
    expect(await pathFor(routeTwo)).toBe(PATH_TWO)
  })

  it('refuses a top type changed meanwhile', async () => {
    await sql`update public.topo_routes set top_type = 'topout' where topo_fk = ${topoId} and route_fk = ${routeOne}`

    expect(await save([{ line: { path: PATH_MOVED }, routeFk: routeOne, was: { path: PATH_ONE } }])).toBe('conflict')
  })

  it('applies a save sent twice once', async () => {
    const changes: Change[] = [
      { line: { path: PATH_MOVED }, routeFk: routeOne, was: { path: PATH_ONE } },
      { line: null, routeFk: routeTwo, was: { path: PATH_TWO } },
    ]

    expect(await save(changes)).toBe('ok')
    expect(await save(changes)).toBe('ok')
    expect(await pathFor(routeOne)).toBe(PATH_MOVED)
    expect(await pathFor(routeTwo)).toBeUndefined()
    expect(await lineEvents()).toBe(1)
  })

  it('refuses an erase of a line someone else redrew', async () => {
    await sql`update public.topo_routes set path = ${PATH_THEIRS} where topo_fk = ${topoId} and route_fk = ${routeTwo}`

    expect(await save([{ line: null, routeFk: routeTwo, was: { path: PATH_TWO } }])).toBe('conflict')
    expect(await pathFor(routeTwo)).toBe(PATH_THEIRS)
  })

  it('refuses a line drawn where someone else drew one meanwhile', async () => {
    await sql`delete from public.topo_routes where topo_fk = ${topoId} and route_fk = ${routeOne}`
    expect(await save([{ line: { path: PATH_THEIRS }, routeFk: routeOne, was: null }], rival)).toBe('ok')

    expect(await save([{ line: { path: PATH_MOVED }, routeFk: routeOne, was: null }])).toBe('conflict')
    expect(await pathFor(routeOne)).toBe(PATH_THEIRS)
  })

  it('saves over a stored path the editor would re-serialise differently', async () => {
    await sql`update public.topo_routes set path = ${NON_CANONICAL_PATH} where topo_fk = ${topoId} and route_fk = ${routeTwo}`

    expect(
      await save([
        { line: { path: PATH_THEIRS, topType: 'topout' }, routeFk: routeTwo, was: { path: NON_CANONICAL_PATH } },
      ]),
    ).toBe('ok')
    expect(await pathFor(routeTwo)).toBe(PATH_THEIRS)
  })

  it('never erases what the editor could not show, and answers that erase as done', async () => {
    await sql`
      insert into public.topo_routes (region_fk, topo_fk, route_fk, path, top_type) values
        (${regionId}, ${topoId}, ${routeGone}, ${PATH_ONE}, 'top'),
        (${regionId}, ${topoId}, ${routeBare}, null, 'top'),
        (${regionId}, ${topoId}, ${routeBlank}, 'not a path', 'top')`

    expect(
      await save([
        { line: null, routeFk: routeGone, was: { path: PATH_ONE } },
        { line: null, routeFk: routeBare, was: null },
        { line: null, routeFk: routeBlank, was: null },
      ]),
    ).toBe('ok')
    expect(await pathFor(routeGone)).toBe(PATH_ONE)
    expect(await pathFor(routeBare)).toBeNull()
    expect(await pathFor(routeBlank)).toBe('not a path')
  })

  it('draws over a stored row the editor could not show', async () => {
    await sql`
      insert into public.topo_routes (region_fk, topo_fk, route_fk, path, top_type)
      values (${regionId}, ${topoId}, ${routeBlank}, 'not a path', 'top')`

    expect(await save([{ line: { path: PATH_MOVED }, routeFk: routeBlank, was: null }])).toBe('ok')
    expect(await pathFor(routeBlank)).toBe(PATH_MOVED)
  })

  it('refuses a line on a soft-deleted route', async () => {
    expect(await save([{ line: { path: PATH_MOVED }, routeFk: routeGone, was: null }])).toBe('topos_routeNotOnBlock')
  })

  it('names routes by uuid, as a device does', async () => {
    const [{ uuid }] = await sql<{ uuid: string }[]>`select uuid from public.routes where id = ${routeOne}`

    expect(await save([{ line: { path: PATH_MOVED }, routeFk: uuid, was: { path: PATH_ONE } }])).toBe('ok')
    expect(await pathFor(routeOne)).toBe(PATH_MOVED)
  })

  it('keeps one row per route when two saves draw the same new line at once', async () => {
    await sql`delete from public.topo_routes where topo_fk = ${topoId}`

    const results = await Promise.all([
      save([{ line: { path: PATH_ONE }, routeFk: routeOne, was: null }]),
      save([{ line: { path: PATH_TWO }, routeFk: routeOne, was: null }], rival),
    ])

    // Both 'ok' when both read before either commits; else the second conflicts. Never a 23505, never two rows.
    expect(results).toContain('ok')
    const [{ count }] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.topo_routes where topo_fk = ${topoId} and route_fk = ${routeOne}`
    expect(count).toBe(1)
  })
})
