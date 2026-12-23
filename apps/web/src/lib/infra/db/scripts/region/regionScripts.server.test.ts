import { removableKind } from '$lib/entities/moderation/moderation/model/dto'
// @vitest-environment node
import { connect } from '$lib/infra/db/connection/testAccounts'
import { reachable, seedUsers } from '$lib/infra/db/connection/testDb'
import { LOCK } from '$lib/infra/remote/access/lock.server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { moveArea } from './move/moveArea'
import { Preflight, type Tx } from './move/regionMove'
import { purgeRegion } from './purge/purgeRegion'
import { splitRegion } from './split/splitRegion'

const pool = connect()
afterAll(() => pool.end())
beforeAll(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'table').mockImplementation(() => {})
})
const ROLLBACK = new Error('rollback')

type Kind = (typeof removableKind)[number]

type World = Awaited<ReturnType<typeof world>>

/** Runs a script function; a preflight abort (a symbol) is swallowed and read off `preflight.failures`. */
async function attempt(run: (preflight: Preflight) => Promise<unknown>): Promise<Preflight> {
  const preflight = new Preflight()
  try {
    await run(preflight)
  } catch (e) {
    if (typeof e !== 'symbol') throw e
  }
  return preflight
}

/** `body` in a transaction that always rolls back. */
async function rolledBack(body: (tx: Tx) => Promise<void>) {
  try {
    await pool.begin(async (tx) => {
      await tx`set local search_path to public`
      await body(tx)
      throw ROLLBACK
    })
  } catch (e) {
    if (e !== ROLLBACK) throw e
  }
}
/** Two regions: `source` holds a root area and, under it, a sector with one row of every reportable kind. */
async function world(tx: Tx, committed?: { source: number; target: number }) {
  const users = await seedUsers({
    admin: 'admin@grnyte.rocks',
    maintainer: 'maintainer@grnyte.rocks',
    user: 'user@grnyte.rocks',
  })
  const one = async (rows: Promise<{ id: number | string }[]>) => (await rows)[0].id as number
  const region = (name: string) =>
    one(tx`insert into regions (name, created_by) values (${name}, ${users.admin.userId}) returning id`)
  const source = committed?.source ?? (await region('__region_scripts_source__'))
  const target = committed?.target ?? (await region('__region_scripts_target__'))
  const member = (regionFk: number, who: keyof typeof users, role: string) =>
    tx`insert into region_members (region_fk, role, is_active, auth_user_fk, user_fk)
       values (${regionFk}, ${role}, true, ${users[who].authId}, ${users[who].userId})`
  await member(source, 'admin', 'region_admin')
  await member(source, 'user', 'region_user')
  await member(source, 'maintainer', 'region_maintainer')
  await member(target, 'admin', 'region_admin')
  await member(target, 'user', 'region_user')

  const by = users.user.userId
  const root = await one(tx`insert into areas (name, type, region_fk, created_by)
    values ('Root', 'area', ${source}, ${by}) returning id`)
  const sector = await one(tx`insert into areas (name, type, parent_fk, region_fk, created_by)
    values ('Sector', 'sector', ${root}, ${source}, ${by}) returning id`)
  const block = await one(tx`insert into blocks (name, "order", area_fk, region_fk, created_by)
    values ('Block', 0, ${sector}, ${source}, ${by}) returning id`)
  const route = await one(tx`insert into routes (name, block_fk, region_fk, created_by, area_fks, area_ids)
    values ('Route', ${block}, ${source}, ${by}, ${[root, sector]}::int[], ${`^${root}$,^${sector}$`}) returning id`)
  const ascent = await one(tx`insert into ascents (type, route_fk, region_fk, created_by)
    values ('flash', ${route}, ${source}, ${by}) returning id`)
  const image = `img-${source}`
  await tx`insert into files (id, path, region_fk, created_by) values (${image}, 'topo.jpg', ${source}, ${by})`
  const file = `asc-${source}`
  await tx`insert into files (id, path, ascent_fk, region_fk, created_by)
    values (${file}, 'send.jpg', ${ascent}, ${source}, ${by})`
  const topo = await one(tx`insert into topos (block_fk, file_fk, region_fk)
    values (${block}, ${image}, ${source}) returning id`)
  await tx`insert into topo_routes (topo_fk, route_fk, top_type, region_fk)
    values (${topo}, ${route}, 'top', ${source})`
  const event = await one(tx`insert into events (verb, route_fk, region_fk, actor_fk)
    values ('create', ${route}, ${source}, ${by}) returning id`)
  const comment = await one(tx`insert into reactions (type, body, event_fk, region_fk, auth_user_fk, user_fk)
    values ('comment', 'Nice line', ${event}, ${source}, ${users.user.authId}, ${by}) returning id`)

  await tx`insert into forecast_links (region_fk, area_fk, block_fk, crag_id, recheck_after, fixture)
    values (${source}, ${root}, null, 1, now(), true), (${source}, ${sector}, null, 1, now(), true),
           (${source}, null, ${block}, 1, now(), true)`
  await tx`insert into forecast_records (region_fk, crag_id, crag_name, date, resolution, refresh_after, fixture)
    values (${source}, 1, 'Crag', '2126-12-21', 'hourly', now(), true)`
  await tx`insert into forecast_cells (region_fk, cell, recheck_after, fixture) values (${source}, '509:141', now(), true)`
  const usage = await one(tx`insert into forecast_usage (region_fk, owner_fk, day, requests)
    values (${source}, ${users.admin.userId}, '2126-12-21', 3) returning id`)

  const objects: Record<Kind, number | string> = {
    area: sector,
    ascent,
    block,
    comment,
    file,
    route,
    topo,
  }
  return { ...users, event, objects, root, sector, source, target, usage }
}

const report = async (tx: Tx, w: World, kind: Kind, objectId: number | string, reporter = w.user) =>
  (
    await tx<{ id: number }[]>`insert into content_reports (ground, object_type, object_id, region_fk, reporter_fk)
     values ('spam', ${kind}, ${String(objectId)}, ${w.source}, ${reporter.userId}) returning id`
  )[0].id
const decide = (tx: Tx, w: World, kind: Kind, objectId: number | string) =>
  tx`insert into moderation_decisions (ground, reason, object_type, object_id, region_fk)
     values ('spam', 'test', ${kind}, ${String(objectId)}, ${w.source})`
const regionOf = async (
  tx: Tx,
  table: 'content_reports' | 'moderation_decisions',
  kind: Kind,
  objectId: number | string,
) =>
  (
    await tx<{ r: null | number }[]>`
    select region_fk as r from ${tx(table)} where object_type = ${kind} and object_id = ${String(objectId)}`
  )[0].r

/** An event on `source` about one object; `change` adds the diff key that makes a subject event a profile or membership edit. */
async function event(tx: Tx, w: World, object: { area_fk?: number; subject_fk?: number }, change?: string) {
  const [{ id }] = await tx<{ id: number }[]>`
    insert into events ${tx({ actor_fk: w.user.userId, region_fk: w.source, verb: 'update', ...object })} returning id`
  if (change != null) {
    await tx`insert into changes (event_fk, column_name, region_fk, subject_fk)
             values (${id}, ${change}, ${w.source}, ${object.subject_fk ?? null})`
  }
  return id
}

/** Each region's change marker (0 without a row). `flush` fires the commit-deferred trigger, then defers again:
 *  immediate mode runs `flush_markers` before `touch_marker` (name order) and strands the last statement's keys. */
async function markers(tx: Tx, regions: number[], flush = false) {
  if (flush) await tx`set constraints all immediate`
  const values = []
  for (const r of regions) {
    values.push(
      (await tx<{ e: number }[]>`select events::int as e from region_counters where region_fk = ${r}`)[0]?.e ?? 0,
    )
  }
  if (flush) await tx`set constraints all deferred`
  return values
}
const comment = async (tx: Tx, w: World, eventId: number) =>
  (
    await tx<{ id: number }[]>`insert into reactions (type, body, event_fk, region_fk, auth_user_fk, user_fk)
      values ('comment', 'A comment', ${eventId}, ${w.source}, ${w.user.authId}, ${w.user.userId}) returning id`
  )[0].id

const split = (tx: Tx, w: World, preflight: Preflight) =>
  splitRegion(tx, preflight, { acceptCommentLoss: true, regionId: w.source })

/** A split that must pass its preflight; returns the region the sector went to. */
async function splitCleanly(tx: Tx, w: World) {
  const preflight = await attempt((p) => split(tx, w, p))
  expect(preflight.failures).toEqual([])
  return (await tx<{ region: number }[]>`select region_fk as region from areas where id = ${w.sector}`)[0].region
}

const moveSector = (tx: Tx, w: World, preflight: Preflight, allowNonMembers = false) =>
  moveArea(tx, preflight, { allowNonMembers, areaId: w.sector, targetParentId: null, targetRegionId: w.target })

/** A move that must pass its preflight. */
async function moveCleanly(tx: Tx, w: World) {
  const preflight = await attempt((p) => moveSector(tx, w, p))
  expect(preflight.failures).toEqual([])
}

describe.skipIf(!reachable)('moveArea', () => {
  it('handles every region-scoped table', () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      await moveCleanly(tx, w)
    }))

  it('carries every kind of report and decision with its object, and leaves a decision on a deleted topo', () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      for (const kind of removableKind) {
        await report(tx, w, kind, w.objects[kind])
        await decide(tx, w, kind, w.objects[kind])
      }
      await decide(tx, w, 'topo', -1)

      await moveCleanly(tx, w)

      for (const kind of removableKind) {
        expect({ kind, region: await regionOf(tx, 'content_reports', kind, w.objects[kind]) }).toEqual({
          kind,
          region: w.target,
        })
        expect({ kind, region: await regionOf(tx, 'moderation_decisions', kind, w.objects[kind]) }).toEqual({
          kind,
          region: w.target,
        })
      }
      expect(await regionOf(tx, 'moderation_decisions', 'topo', -1)).toBe(w.source)
    }))

  it("drops the source's forecast, which may name the crag next to the moved area, and keeps its request count", () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      await moveCleanly(tx, w)

      for (const table of ['forecast_links', 'forecast_records', 'forecast_cells']) {
        expect(await tx`select 1 from ${tx(table)} where region_fk in (${w.source}, ${w.target})`).toHaveLength(0)
      }
      const usage = await tx`select region_fk, requests from forecast_usage where id = ${w.usage}`
      expect([...usage]).toEqual([{ region_fk: w.source, requests: 3 }])
    }))

  for (const [label, membership] of [
    ['no membership', null],
    ['an inactive one', { active: false, role: 'region_user' }],
    ['one without region.read', { active: true, role: 'app_admin' }],
  ] as const) {
    it(`refuses a moving report whose reporter has ${label} in the target, even allowing non-members`, () =>
      rolledBack(async (tx) => {
        const w = await world(tx)
        if (membership != null) {
          await tx`insert into region_members (region_fk, role, is_active, auth_user_fk, user_fk)
                   values (${w.target}, ${membership.role}, ${membership.active},
                           ${w.maintainer.authId}, ${w.maintainer.userId})`
        }
        const id = await report(tx, w, 'route', w.objects.route, w.maintainer)

        const preflight = await attempt((p) => moveSector(tx, w, p, true))
        expect(preflight.failures).toEqual([expect.stringContaining(`report ${id} `)])
      }))
  }

  it("moves both regions' change markers through its triggers", () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      const before = await markers(tx, [w.source, w.target], true)
      await attempt((p) => moveSector(tx, w, p))
      const after = await markers(tx, [w.source, w.target], true)
      expect(after[0]).toBeGreaterThan(before[0])
      expect(after[1]).toBeGreaterThan(before[1])
    }))
})

describe.skipIf(!reachable)('splitRegion', () => {
  it('refuses reports no new region can hold, naming each', () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      const rootCard = await comment(tx, w, await event(tx, w, { area_fk: w.root }))
      const profileCard = await comment(tx, w, await event(tx, w, { subject_fk: w.user.userId }, 'username'))
      const membershipCard = await comment(tx, w, await event(tx, w, { subject_fk: w.user.userId }, 'role'))
      const ids = [
        await report(tx, w, 'area', w.root),
        await report(tx, w, 'comment', rootCard),
        await report(tx, w, 'comment', profileCard),
        await report(tx, w, 'comment', membershipCard),
        await report(tx, w, 'topo', -1),
      ]

      const preflight = await attempt((p) => split(tx, w, p))
      for (const id of ids) expect(preflight.failures).toContainEqual(expect.stringContaining(`report ${id} `))
    }))

  it('carries reports and decisions on surviving content, and unsets the region of those on what it dissolves', () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      const profileCard = await comment(tx, w, await event(tx, w, { subject_fk: w.user.userId }, 'username'))
      await report(tx, w, 'route', w.objects.route)
      await decide(tx, w, 'route', w.objects.route)
      await decide(tx, w, 'area', w.root)
      await decide(tx, w, 'comment', profileCard)
      await decide(tx, w, 'topo', -1)

      const region = await splitCleanly(tx, w)
      expect(region).not.toBe(w.source)
      expect(await regionOf(tx, 'content_reports', 'route', w.objects.route)).toBe(region)
      expect(await regionOf(tx, 'moderation_decisions', 'route', w.objects.route)).toBe(region)
      expect(await regionOf(tx, 'moderation_decisions', 'area', w.root)).toBeNull()
      expect(await regionOf(tx, 'moderation_decisions', 'comment', profileCard)).toBeNull()
      expect(await regionOf(tx, 'moderation_decisions', 'topo', -1)).toBeNull()
    }))

  it("drops the dissolved region's forecast and keeps its request count without a region", () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      const region = await splitCleanly(tx, w)

      for (const table of ['forecast_links', 'forecast_records', 'forecast_cells']) {
        expect(await tx`select 1 from ${tx(table)} where region_fk in (${w.source}, ${region})`, table).toHaveLength(0)
      }
      const usage = await tx`select region_fk, requests from forecast_usage where id = ${w.usage}`
      expect([...usage]).toEqual([{ region_fk: null, requests: 3 }])
    }))

  it("deletes the dissolved region's change marker and moves each new region's, as its triggers would have", () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      expect((await markers(tx, [w.source], true))[0]).toBeGreaterThan(0)

      const region = await splitCleanly(tx, w)
      const left = await tx`select 1 from region_counters where region_fk = ${w.source}`
      expect(left).toHaveLength(0)
      expect((await markers(tx, [region]))[0]).toBeGreaterThan(0)
    }))

  it("moves the account marker of everyone whose notifications it moved, and no one else's", () =>
    rolledBack(async (tx) => {
      const w = await world(tx)
      await tx`insert into notifications (auth_user_fk, user_fk, region_fk, source_type, route_fk)
               values (${w.user.authId}, ${w.user.userId}, ${w.source}, 'comment', ${w.objects.route})`
      const inbox = async (authId: string) =>
        (await tx<{ n: number }[]>`select notifications::int as n from user_counters where auth_user_fk = ${authId}`)[0]
          ?.n ?? 0
      await markers(tx, [], true)
      // Other suites notify the shared seed maintainer; hold its marker still until the rollback.
      await tx`select 1 from user_counters where auth_user_fk = ${w.maintainer.authId} for update`
      const before = [await inbox(w.user.authId), await inbox(w.maintainer.authId)]

      const preflight = await attempt((p) => split(tx, w, p))
      expect(preflight.failures).toEqual([])

      expect(await inbox(w.user.authId)).toBeGreaterThan(before[0])
      expect(await inbox(w.maintainer.authId)).toBe(before[1])
    }))
})

describe.skipIf(!reachable)('purgeRegion', () => {
  for (const [label, dropRegion, expected] of [
    ['keeping the region leaves its decisions with it', false, 'source'],
    ['dropping the region keeps its decisions without one', true, null],
  ] as const) {
    it(label, () =>
      rolledBack(async (tx) => {
        const w = await world(tx)
        await decide(tx, w, 'route', w.objects.route)

        await purgeRegion(tx, { dropRegion, regionId: w.source })

        const region = await regionOf(tx, 'moderation_decisions', 'route', w.objects.route)
        expect(region).toBe(expected == null ? null : w.source)
        expect(await tx`select 1 from forecast_links where region_fk = ${w.source}`).toHaveLength(0)
        const [usage] = await tx`select region_fk, requests from forecast_usage where id = ${w.usage}`
        expect(usage).toEqual({ region_fk: expected == null ? null : w.source, requests: 3 })
      }),
    )
  }
})

describe.skipIf(!reachable)('region-level locks', () => {
  // Committed, so the holding connection can see and lock the rows; the rest of each fixture rolls back.
  const holder = connect()
  let regions: { owner: number; source: number; target: number }
  beforeAll(async () => {
    const { admin } = await seedUsers({ admin: 'admin@grnyte.rocks' })
    const [source, target] = await holder<{ id: number }[]>`
      insert into regions (name, created_by)
      values ('__region_scripts_lock_source__', ${admin.userId}), ('__region_scripts_lock_target__', ${admin.userId})
      returning id`
    regions = { owner: admin.userId, source: source.id, target: target.id }
  })
  afterAll(async () => {
    await holder`delete from regions where id in ${holder([regions.source, regions.target])}`
    await holder.end()
  })

  /** Runs `run` while a second connection holds `lock`; a run that waits for it hits `lock_timeout`. */
  async function whileHeld(lock: (t: Tx) => Promise<unknown>, run: () => Promise<unknown>) {
    let release!: () => void
    let ready!: () => void
    const locked = new Promise<void>((r) => (ready = r))
    const holding = holder.begin(async (t) => {
      await lock(t)
      ready()
      await new Promise<void>((r) => (release = r))
    })
    await locked
    try {
      return await run()
    } finally {
      release()
      await holding
    }
  }

  const advisory = (namespace: string, key: number) => (t: Tx) =>
    t`select pg_advisory_xact_lock(hashtext(${namespace}), ${key}::int)`
  // What a settings update in flight holds: it blocks `for update`, not the key-share locks of foreign keys.
  const row = (id: number) => (t: Tx) => t`select 1 from regions where id = ${id} for no key update`

  const cases: [string, 'move' | 'split', () => (t: Tx) => Promise<unknown>][] = [
    ["split waits for the source's row", 'split', () => row(regions.source)],
    ["split waits for the source's members", 'split', () => advisory(LOCK.regionMembers, regions.source)],
    ["split waits for the owner's regions", 'split', () => advisory(LOCK.regionOwner, regions.owner)],
    ["a move waits for the source's row", 'move', () => row(regions.source)],
    ["a move waits for the target's row", 'move', () => row(regions.target)],
    ["a move waits for the target's members", 'move', () => advisory(LOCK.regionMembers, regions.target)],
  ]
  for (const [label, script, lock] of cases) {
    it(label, async () => {
      const waited = await rolledBack(async (tx) => {
        const w = await world(tx, regions)
        await tx`set local lock_timeout = '300ms'`
        await whileHeld(lock(), () => attempt((p) => (script === 'split' ? split(tx, w, p) : moveSector(tx, w, p))))
      }).catch((e: { code?: string; query?: string }) => e)
      // On the lock itself, not on a later write that happens to touch the same row.
      expect(waited).toMatchObject({ code: '55P03' })
      expect((waited as { query?: string }).query).toMatch(/for update|pg_advisory_xact_lock/)
    })
  }
})
