/**
 * `topos.saveLines`' staleness refusal, through the mutate endpoint in a real RLS transaction.
 *
 * No sync lag needed: two admins on one photo is enough, because the second Save carries a set that
 * never held the first one's line. Scoped to route ids, so a moved line is deliberately not stale.
 */
import { dropGuidebookRegion, reachable, seedRegion, sql, type SeedUser } from '$lib/db/testDb'
import { pushRefusal, writeClient } from '$lib/remote/testHarness'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { topoLinesFingerprint, topoLinesWasFingerprint } from './fingerprint'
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

/** Anything but a save that landed or the staleness refusal is a failure of the test itself. */
async function save(
  known: string | undefined,
  lines: { path: string; routeFk: number }[],
  by = client,
): Promise<'ok' | 'refused'> {
  const result = await by.push('topos.saveLines', {
    known,
    lines: lines.map((line) => ({ ...line, topType: 'top' })),
    topoId,
  })
  if (result.error == null) return 'ok'
  if (pushRefusal(result).message === 'topos_linesStale') return 'refused'
  throw new Error(result.message)
}

const drawnRoutes = async () =>
  (
    await sql<{ routeFk: number }[]>`
      select route_fk as "routeFk" from public.topo_routes
      where topo_fk = ${topoId} and path is not null and path <> '' order by route_fk`
  ).map((row) => row.routeFk)

const pathFor = async (routeFk: number) =>
  (
    await sql<{ path: null | string }[]>`
    select path from public.topo_routes where topo_fk = ${topoId} and route_fk = ${routeFk}`
  ).at(0)?.path

const currentFingerprint = async () => topoLinesFingerprint(await drawnRoutes())

describe.skipIf(!reachable)('saveTopoLines staleness guard', () => {
  it('accepts a save whose fingerprint still describes the stored lines', async () => {
    // The positive control for every refusal below: same call shape, and it lands.
    const known = await currentFingerprint()

    expect(await save(known, [{ path: PATH_ONE, routeFk: routeOne }])).toBe('ok')
    expect(await drawnRoutes()).toEqual([routeOne])
  })

  it('does not count a soft-deleted route’s line, which the editor never loaded', async () => {
    // Its row survives `deleteRoute` so a restore can bring the line back, and the editor cannot
    // see it. Counting it would put a route in the server's basis that no client can ever name,
    // and this photo would refuse every save from then on.
    await sql`
      insert into public.topo_routes (region_fk, topo_fk, route_fk, path, top_type)
      values (${regionId}, ${topoId}, ${routeGone}, ${PATH_TWO}, 'top')`
    const known = topoLinesFingerprint([routeOne, routeTwo])

    expect(
      await save(known, [
        { path: PATH_ONE, routeFk: routeOne },
        { path: PATH_TWO, routeFk: routeTwo },
      ]),
    ).toBe('ok')
    // And the same liveness rule keeps the delete loop off it.
    expect(await pathFor(routeGone)).toBe(PATH_TWO)
  })

  it('does not count or erase a row with nothing drawn on it', async () => {
    // No path at all, and a path that is only whitespace. Neither draws anything, so the editor
    // never shows either: counting one would refuse this photo forever, and hard-deleting one
    // would pull it out from under `deleteRoute`.
    await sql`
      insert into public.topo_routes (region_fk, topo_fk, route_fk, path, top_type) values
        (${regionId}, ${topoId}, ${routeBare}, ${null}, 'top'),
        (${regionId}, ${topoId}, ${routeBlank}, ' ', 'top')`
    const known = topoLinesFingerprint([routeOne, routeTwo])

    expect(await save(known, [{ path: PATH_ONE, routeFk: routeOne }])).toBe('ok')
    // Row by row rather than through `drawnRoutes`, whose SQL does not trim and so counts ' '.
    expect(await pathFor(routeTwo)).toBeUndefined()
    expect(await pathFor(routeBare)).toBeNull()
    expect(await pathFor(routeBlank)).toBe(' ')
  })

  it('refuses a save that never saw a line another editor added, and deletes nothing', async () => {
    // The second admin loaded one line. The first drew a second and saved. Without the guard this
    // Save posts only what it knew about and erases the other one.
    const stale = topoLinesFingerprint([routeOne])

    expect(await save(stale, [{ path: PATH_ONE, routeFk: routeOne }])).toBe('refused')
    expect(await drawnRoutes()).toEqual([routeOne, routeTwo].sort((a, b) => a - b))
  })

  it('refuses a save that omits the fingerprint, so an old client cannot bypass it', async () => {
    // Defaulted to '' rather than left optional: '' can never equal a real fingerprint, which
    // always carries a count prefix, so the omission fails the comparison rather than skipping it.
    expect(await save(undefined, [{ path: PATH_ONE, routeFk: routeOne }])).toBe('refused')
    expect(await drawnRoutes()).toEqual([routeOne, routeTwo].sort((a, b) => a - b))
  })

  it('refuses the empty set an editor that never loaded the lines would post', async () => {
    expect(await save(topoLinesFingerprint([]), [])).toBe('refused')
    expect(await drawnRoutes()).toEqual([routeOne, routeTwo].sort((a, b) => a - b))
  })

  it('refuses before the first write, so a rejected save leaves no half-applied upsert', async () => {
    // The submitted path for route one differs from what is stored. If the guard ran after the
    // upsert loop the refusal would still have moved that line.
    const stale = topoLinesFingerprint([routeOne])

    expect(await save(stale, [{ path: 'M0.9,0.9 L0.9,0.1', routeFk: routeOne }])).toBe('refused')
    expect(await pathFor(routeOne)).toBe(PATH_ONE)
  })

  it('ignores a line whose path cannot be parsed, because the editor never showed it', async () => {
    // `toTopoViews` drops lines that parse to no points, so the editor can never name this one.
    // Counting it server-side would make the photo permanently unsaveable.
    await sql`update public.topo_routes set path = 'Z' where topo_fk = ${topoId} and route_fk = ${routeTwo}`

    expect(await save(topoLinesFingerprint([routeOne]), [{ path: PATH_ONE, routeFk: routeOne }])).toBe('ok')
    // Outside the proof, so outside the delete too: nobody could have erased what they never saw.
    expect(await pathFor(routeTwo)).toBe('Z')
  })

  it('accepts a moved line, because a move is not a replacement', async () => {
    // The deliberate scope limit. `erased()` deletes on route membership, so that is all the guard
    // measures. Widening it to paths would refuse this save, which takes nothing away.
    const moved = 'M0.9,0.9 L0.9,0.1'

    expect(
      await save(await currentFingerprint(), [
        { path: moved, routeFk: routeOne },
        { path: PATH_TWO, routeFk: routeTwo },
      ]),
    ).toBe('ok')
    expect(await pathFor(routeOne)).toBe(moved)
    expect(await drawnRoutes()).toEqual([routeOne, routeTwo].sort((a, b) => a - b))
  })

  it('keeps one row per route when two saves draw the same new line at once', async () => {
    await sql`delete from public.topo_routes where topo_fk = ${topoId}`
    const known = topoLinesFingerprint([])

    const results = await Promise.all([
      save(known, [{ path: PATH_ONE, routeFk: routeOne }]),
      save(known, [{ path: PATH_TWO, routeFk: routeOne }], rival),
    ])

    // Both 'ok' when both read before either commits; under load the second may read the first's
    // row and be refused by `known`, which is the guard working. Never a 23505, never two rows.
    expect(results).toContain('ok')
    const [{ count }] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.topo_routes where topo_fk = ${topoId} and route_fk = ${routeOne}`
    expect(count).toBe(1)
  })
})

/** What the editor hashes: the stored lines' own text, as the handler's `visible()` keeps them. */
const storedWas = async () =>
  topoLinesWasFingerprint(
    await sql<{ path: string; routeFk: number; topType: 'top' | 'topout' }[]>`
      select route_fk as "routeFk", path, top_type as "topType" from public.topo_routes
      where topo_fk = ${topoId} and path is not null and path <> ''`,
  )

const pushWas = (
  was: string,
  lines: { path: string; routeFk: number }[],
  wasLines: Record<string, null | string> = { [routeOne]: PATH_ONE },
  by = client,
) =>
  by.push('topos.saveLines', {
    lines: lines.map((line) => ({ ...line, topType: 'top' })),
    topoId,
    touched: Object.keys(wasLines).map(Number),
    was,
    wasLines,
  })

async function saveWas(was: string, lines: { path: string; routeFk: number }[]): Promise<'ok' | 'refused'> {
  const result = await pushWas(was, lines)
  if (result.error == null) return 'ok'
  if (
    pushRefusal(result).message === 'queued_fieldChanged' &&
    (result.details as undefined | { field?: string })?.field === 'lines'
  )
    return 'refused'
  throw new Error(result.message)
}

const PATH_MOVED = 'M0.15,0.9 L0.25,0.1'

describe.skipIf(!reachable)('saveTopoLines with `was`', () => {
  it('applies the same save once when it is sent twice', async () => {
    const was = await storedWas()
    const lines = [
      { path: PATH_MOVED, routeFk: routeOne },
      { path: PATH_TWO, routeFk: routeTwo },
    ]

    expect(await saveWas(was, lines)).toBe('ok')
    expect(await saveWas(was, lines)).toBe('ok')

    expect(await pathFor(routeOne)).toBe(PATH_MOVED)
    const [changes] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.changes c join public.events e on e.id = c.event_fk
      where e.region_fk = ${regionId} and c.column_name = 'topo'`
    expect(changes.count).toBe(1)
  })

  it('refuses a save when another member redrew a line meanwhile, keeping theirs', async () => {
    const was = await storedWas()
    await sql`update public.topo_routes set path = ${PATH_MOVED} where topo_fk = ${topoId} and route_fk = ${routeTwo}`

    expect(
      await saveWas(was, [
        { path: PATH_MOVED, routeFk: routeOne },
        { path: PATH_TWO, routeFk: routeTwo },
      ]),
    ).toBe('refused')
    expect(await pathFor(routeOne)).toBe(PATH_ONE)
    expect(await pathFor(routeTwo)).toBe(PATH_MOVED)
  })

  it('names no line when only an untouched one was redrawn', async () => {
    const was = await storedWas()
    await sql`update public.topo_routes set path = ${PATH_MOVED} where topo_fk = ${topoId} and route_fk = ${routeTwo}`

    const result = await pushWas(was, [
      { path: PATH_MOVED, routeFk: routeOne },
      { path: PATH_TWO, routeFk: routeTwo },
    ])

    expect(result.details).toEqual({ conflicts: [], field: 'lines' })
  })

  it('names a touched line someone redrew, with who and when', async () => {
    const was = await storedWas()
    const lines = (one: string) => [
      { path: one, routeFk: routeOne },
      { path: PATH_TWO, routeFk: routeTwo },
    ]
    expect((await pushWas(was, lines(PATH_MOVED), { [routeOne]: PATH_ONE }, rival)).error).toBeUndefined()
    const [{ at }] = await sql<{ at: Date }[]>`
      select created_at as at from public.events where region_fk = ${regionId} order by id desc limit 1`

    const result = await pushWas(was, lines('M0.3,0.9 L0.4,0.1'))

    expect(result.details).toEqual({
      conflicts: [{ at: at.toISOString(), by: maintainer.userId, field: 'lines', line: routeOne }],
      field: 'lines',
    })
  })

  it('matches a stored path the editor would re-serialise differently', async () => {
    await sql`update public.topo_routes set path = ${NON_CANONICAL_PATH} where topo_fk = ${topoId} and route_fk = ${routeTwo}`
    const was = await storedWas()

    expect(
      await saveWas(was, [
        { path: PATH_MOVED, routeFk: routeOne },
        { path: 'M0.3,0.9 L0.4,0.1', routeFk: routeTwo },
      ]),
    ).toBe('ok')
    expect(await pathFor(routeOne)).toBe(PATH_MOVED)
  })
})

describe.skipIf(!reachable)('a save keyed by route uuid', () => {
  const uuidOf = async (id: number) =>
    (await sql<{ uuid: string }[]>`select uuid from public.routes where id = ${id}`)[0].uuid

  it('applies over a was hashed by uuid, and refuses one stale under either keying', async () => {
    const [one, two] = [await uuidOf(routeOne), await uuidOf(routeTwo)]
    const was = topoLinesWasFingerprint([
      { path: PATH_ONE, routeFk: one, topType: 'top' },
      { path: PATH_TWO, routeFk: two, topType: 'top' },
    ])
    const push = (wasArg: string) =>
      client.push('topos.saveLines', {
        lines: [{ path: PATH_ONE, routeFk: one, topType: 'top' }],
        topoId,
        touched: [two],
        was: wasArg,
        wasLines: { [two]: PATH_TWO },
      })

    expect(pushRefusal(await push('stale'))).toMatchObject({ message: 'queued_fieldChanged' })
    expect(pushRefusal(await push(was))).toEqual({})
    expect(await drawnRoutes()).toEqual([routeOne])
  })
})
