import { deleteEvent, insertEvent } from '$lib/entities/feed/event/emit/event.server'
import { zero } from '$lib/entities/feed/event/emit/testContext'
import { SYNC_QUEUE_STUCK } from '$lib/entities/feed/notification/alerts/errorAlert.server'
import { toggleReactionRow } from '$lib/entities/feed/reaction/write/edit.server'
import { repoint } from '$lib/entities/guidebook/merge/write/repoint.server'
import { deleteAccountData } from '$lib/entities/membership/user/account/delete.server'
/**
 * The sync flags under concurrent writers, the worker's own rules, who may touch `sync_internal`, the stuck-queue
 * alert, and agreement with the server's `listEvents`. Observed through what an account holds (`SyncedWorld`) and
 * how many worker runs pass, never through the queue's rows. Serial (`SERIAL_TESTS`): it runs concurrent
 * transactions, reads whole tables and times worker runs.
 */
import { db } from '$lib/infra/db/connection/db.server'
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import * as schema from '$lib/infra/db/schema/schema'
import { applyOps } from '$lib/infra/db/scripts/guidebook/guidebookApply'
import { parseOps } from '$lib/infra/db/scripts/guidebook/guidebookPlan'
import { Preflight, type Tx } from '$lib/infra/db/scripts/region/move/regionMove'
import { getUserPermissions } from '$lib/infra/hooks/auth.server'
import { queries } from '$lib/sync/zero/query/queries'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { POST } from '../../../../routes/api/tasks/cleanup/+server'
import { SyncedWorld, type Held } from './evaluate.server'
import {
  ascentEvents,
  dropSeededRegions,
  holdOpen,
  seedFeedRegion,
  settle,
  workerRun,
  type Db,
  type SeededRegion,
} from './syncFlags.fixture'

const alertAppAdmins = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('$lib/entities/feed/notification/alerts/adminAlert.server', () => ({ alertAppAdmins }))
// The rest of the cleanup task, as `cleanup.server.test.ts` stubs it.
vi.mock('$lib/infra/db/connection/supabaseAdmin.server', () => ({
  supabaseAdmin: () => ({ storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) } }),
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each suite that runs the cleanup task declares its own
vi.mock('$lib/infra/remote/access/cron.server', () => ({ isCronAuthorized: () => true }))
vi.mock('$lib/infra/media/videos/provider.server', () => ({
  getVideoProvider: () => ({ deleteVideo: async () => {}, listStaleUploads: async () => [] }),
}))
vi.mock('$lib/entities/guidebook/file/cleanup/cleanup.server', async (original) => ({
  ...(await original<object>()),
  reportBunnyOrphans: async () => {},
}))
vi.mock('$lib/entities/guidebook/file/model/readiness.server', () => ({ reconcileReadiness: async () => 0 }))

const REGION_NAME = '__flags_region__'
type Category = 'ascent' | 'update'

let member: SeedUser
let other: SeedUser

beforeAll(async () => {
  if (!reachable) return
  await dropSeededRegions([REGION_NAME])
  member = await createThrowawayUser('flags_member')
  other = await createThrowawayUser('flags_other')
}, 60_000)

afterAll(async () => {
  if (reachable) {
    await dropSeededRegions([REGION_NAME])
    await sql`delete from public.client_error_logs where error = ${SYNC_QUEUE_STUCK}`
    await dropThrowawayUser(member)
    await dropThrowawayUser(other)
  }
  await sql.end()
}, 120_000)

const seeded = (by = member) => seedFeedRegion(REGION_NAME, by)

/** Re-checks a region as `enqueue_region` does, drains it, and returns what the member then holds. */
async function afterRebuild(region: number): Promise<Held[]> {
  await sql`select sync_internal.enqueue_region(${region}::int)`
  await settle([region])
  return holdingsOf(member.authId, [region])
}

/** What `authId` holds of these regions, replicated now. */
async function holdingsOf(authId: string, regions: number[]): Promise<Held[]> {
  const world = new SyncedWorld()
  world.add('region_members', await sql`select * from public.region_members`)
  for (const table of ['events', 'changes', 'reactions']) {
    world.add(table, await sql`select * from ${sql('public.' + table)} where region_fk = any(${regions})`)
  }
  return world.holdings(authId)
}

const categoryOf = (data: Held['data']): Category =>
  data.ascent_fk != null && data.verb !== 'remove' ? 'ascent' : 'update'

/** The server's answer for one region and category: the feed's first 100. */
async function serverWindow(region: number, category: Category, by = member): Promise<number[]> {
  const ctx = { authUserId: by.authId, pageState: await getUserPermissions(by.authId) }
  const rows = (await zero.run(
    queries.listEvents.fn({ args: { category, limit: 100, regionFk: region }, ctx }) as never,
  )) as { id: number }[]
  return rows.map((row) => row.id).sort((a, b) => a - b)
}

/** The held window of one region and category, ids ascending. */
async function windowOf(region: number, category: Category, by = member): Promise<number[]> {
  const rows = (await holdingsOf(by.authId, [region])).filter(
    (row) => row.table === 'events' && Number(row.data.feed_recent) === 1 && categoryOf(row.data) === category,
  )
  // An event with both flags matches both branches of the feed query: one row on the device.
  return sorted([...new Set(rows.map((row) => Number(row.data.id)))])
}

const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b)
const newest100 = (ids: number[]) => sorted(ids).slice(-100)

/** A region whose ascent window is full: 100 events, settled. */
async function fullRegion(by = member): Promise<{ ids: number[]; seeded: SeededRegion }> {
  const made = await seeded(by)
  const ids = await ascentEvents(made, by, 100, { endsAgo: 100 })
  await settle([made.region])
  return { ids, seeded: made }
}

describe.skipIf(!reachable)('concurrent writers and the worker', () => {
  it('holds exactly 100 after one run when two writers add to one category at once', async () => {
    const { ids, seeded: c } = await fullRegion()
    const writers = [
      holdOpen((tx) => ascentEvents(c, member, 1, { db: tx })),
      holdOpen((tx) => ascentEvents(c, member, 1, { db: tx })),
    ]
    const added = (await Promise.all(writers.map((writer) => writer.opened))).flat()
    await Promise.all(writers.map((writer) => writer.commit()))
    await workerRun()

    expect(await windowOf(c.region, 'ascent')).toEqual(newest100([...ids, ...added]))
  })

  it('skips a row a writer holds instead of waiting for it, and finishes once it is released', async () => {
    const { ids, seeded: c } = await fullRegion()
    // The window's boundary (rank 100), held by an uncommitted delete.
    const deleting = holdOpen((tx) => tx`delete from public.events where id = ${ids[0]}`)
    await deleting.opened
    const inserting = Date.now()
    const [added] = await ascentEvents(c, member, 1)
    const insertTook = Date.now() - inserting
    const started = Date.now()
    const run = workerRun()
    const finished = await Promise.race([
      run.then(() => true),
      new Promise((resolve) => setTimeout(resolve, 1500, false)),
    ])
    const runTook = Date.now() - started
    await deleting.commit()
    await run
    await settle([c.region])

    expect([finished, runTook < 1000, insertTook < 500]).toEqual([true, true, true])
    expect(await windowOf(c.region, 'ascent')).toEqual([...ids.slice(1), added])
  })

  it('commits every writer that deadlocks when flags are recomputed inside its transaction', async () => {
    const asDrizzle = (tx: Db) =>
      drizzle(Object.assign(tx, { options: sql.options }) as unknown as postgres.Sql, { schema })
    /** A writer and an insert into the same category, committed together. */
    const together = async (c: SeededRegion, write: ReturnType<typeof holdOpen>, category: Category) => {
      const inserting = holdOpen(async (tx) => {
        if (category === 'ascent') await ascentEvents(c, member, 1, { db: tx })
        else
          await tx`insert into public.events (region_fk, route_fk, actor_fk, verb)
          values (${c.region}, ${c.route}, ${member.userId}, 'update')`
      })
      await Promise.all([write.opened, inserting.opened])
      await Promise.all([write.commit(), inserting.commit()])
      await settle([c.region])
      expect(await windowOf(c.region, category)).toEqual(await serverWindow(c.region, category))
    }

    // An emoji swap (`toggleReactionRow`), by a second member on the window's oldest event.
    const swap = await fullRegion()
    await sql`
      insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
      values (${swap.seeded.region}, 'region_user', true, ${other.authId}, ${other.userId})`
    const reactor = { authUserFk: other.authId, id: other.userId } as never
    type HandlerDb = Parameters<typeof toggleReactionRow>[1]['db']
    const toggle = (emoji: string, tx: HandlerDb) =>
      toggleReactionRow({ emoji, eventId: swap.ids[0] }, { afterCommit: () => {}, db: tx, user: reactor })
    await db.transaction((tx) => toggle('🔥', tx))
    await together(
      swap.seeded,
      holdOpen(
        (tx: HandlerDb) => toggle('👍', tx),
        (body) => db.transaction(body),
      ),
      'ascent',
    )

    // A boundary delete (`deleteEvent`) and a refloat (`insertEvent` joining an open event).
    const boundary = await fullRegion()
    const [{ id: lone }] = await sql<{ id: number }[]>`
      insert into public.ascents (region_fk, created_by, route_fk, type)
      values (${boundary.seeded.region}, ${member.userId}, ${boundary.seeded.route}, 'flash') returning id`
    await sql`update public.events set ascent_fk = ${lone} where id = ${boundary.ids[0]}`
    await settle([boundary.seeded.region])
    const object = { id: lone, type: 'ascent' } as const
    await together(
      boundary.seeded,
      holdOpen((tx) => deleteEvent(asDrizzle(tx), { object, regionFk: boundary.seeded.region })),
      'ascent',
    )
    const refloat = {
      actorFk: member.userId,
      object: { id: boundary.seeded.ascent, type: 'ascent' },
      regionFk: boundary.seeded.region,
      verb: 'create',
    } as const
    await together(
      boundary.seeded,
      holdOpen((tx) => insertEvent(asDrizzle(tx), refloat)),
      'ascent',
    )

    // An entity merge (`repoint`) of a route whose events fill the update window.
    const merging = await seeded()
    const [{ id: gone }] = await sql<{ id: number }[]>`
      insert into public.routes (name, block_fk, region_fk, created_by)
      values ('__flags_gone__', ${merging.block}, ${merging.region}, ${member.userId}) returning id`
    await sql`
      insert into public.events (region_fk, route_fk, actor_fk, verb, created_at)
      select ${merging.region}, case when g % 2 = 0 then ${gone}::int else ${merging.route}::int end, ${member.userId}, 'update',
        now() - make_interval(secs => 200 - g)
      from generate_series(1, 100) g`
    await settle([merging.region])
    await together(
      merging,
      holdOpen(async (tx) => {
        await repoint(asDrizzle(tx), 'events', 'route_fk', gone, merging.route)
        await repoint(asDrizzle(tx), 'changes', 'route_fk', gone, merging.route)
      }),
      'update',
    )

    // A hard ascent delete, whose events (the window's oldest ten) cascade.
    const hard = await fullRegion()
    const [{ id: logged }] = await sql<{ id: number }[]>`
      insert into public.ascents (region_fk, created_by, route_fk, type)
      values (${hard.seeded.region}, ${member.userId}, ${hard.seeded.route}, 'flash') returning id`
    await sql`update public.events set ascent_fk = ${logged} where id = any(${hard.ids.slice(0, 10)})`
    await settle([hard.seeded.region])
    await together(
      hard.seeded,
      holdOpen((tx) => tx`delete from public.ascents where id = ${logged}`),
      'ascent',
    )

    // Two account deletions (`deleteAccountData`) of members who share the region.
    const shared = await fullRegion()
    const leaving = [await createThrowawayUser('flags_leaving_a'), await createThrowawayUser('flags_leaving_b')]
    try {
      for (const user of leaving) {
        await sql`
          insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
          values (${shared.seeded.region}, 'region_user', true, ${user.authId}, ${user.userId})`
        const [{ id: theirs }] = await sql<{ id: number }[]>`
          insert into public.ascents (region_fk, created_by, route_fk, type)
          values (${shared.seeded.region}, ${user.userId}, ${shared.seeded.route}, 'flash') returning id`
        await sql`
          insert into public.events (region_fk, ascent_fk, actor_fk, verb) values (${shared.seeded.region}, ${theirs}, ${user.userId}, 'create')`
      }
      await settle([shared.seeded.region])
      // The two deletions share rows (the route's grade), so they run to commit while the insert is held open.
      const inserting = holdOpen((tx) => ascentEvents(shared.seeded, member, 1, { db: tx }))
      await inserting.opened
      await Promise.all([
        ...leaving.map((user) =>
          sql.begin((tx) =>
            deleteAccountData(asDrizzle(tx as unknown as Db), { authUserFk: user.authId, id: user.userId }, []),
          ),
        ),
        inserting.commit(),
      ])
      await settle([shared.seeded.region])

      expect(await windowOf(shared.seeded.region, 'ascent')).toEqual(await serverWindow(shared.seeded.region, 'ascent'))
    } finally {
      for (const user of leaving) {
        await sql`delete from public.region_members where user_fk = ${user.userId}`
        await dropThrowawayUser(user)
      }
    }
  }, 60_000)

  it('skips a key whose newest event is deleted before the run records it, and settles it on a later run', async () => {
    const c = await seeded()
    const [{ id: newest }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, route_fk, actor_fk, verb) values (${c.region}, ${c.route}, ${member.userId}, 'update')
      returning id`
    // Stands in for a delete that commits between the run reading the newest event and recording it.
    await sql`
      create function public.__flags_vanish() returns trigger language plpgsql as $$
      begin delete from public.events where id = new.event_fk; return new; end $$`
    await sql`
      create trigger __flags_vanish before insert on sync_internal.latest_events
      for each row execute function public.__flags_vanish()`
    const run = workerRun().then(
      () => 'completed',
      (error: { code?: string }) => error.code,
    )
    try {
      await run
    } finally {
      await sql`drop trigger __flags_vanish on sync_internal.latest_events`
      await sql`drop function public.__flags_vanish()`
    }
    await settle([c.region])
    const held = await holdingsOf(member.authId, [c.region])

    expect(await run).toBe('completed')
    expect(held.filter((row) => row.table === 'events').map((row) => Number(row.data.id))).toContain(newest)
  })

  it('changes nothing while another run is open, and the open run lands on commit', async () => {
    const { ids, seeded: c } = await fullRegion()
    const [added] = await ascentEvents(c, member, 1)
    const first = holdOpen((tx) => workerRun(tx))
    await first.opened
    const second = await workerRun()
    const during = await windowOf(c.region, 'ascent')
    await first.commit()

    expect(second).toBe(0)
    expect(during).toEqual([...ids, added])
    expect(await windowOf(c.region, 'ascent')).toEqual([...ids.slice(1), added])
  })

  it('spreads more work than one run may do over a few runs, none over 0.8 s', async () => {
    // Keys that earlier tests left are older and would take the runs counted below.
    while ((await workerRun()) > 0);
    const seededRegions: SeededRegion[] = []
    for (let i = 0; i < 12; i++) {
      const c = await seeded()
      // Flagged at insert; each pair's run unflags 2,900.
      await ascentEvents(c, member, 3000, { endsAgo: 10 })
      seededRegions.push(c)
    }
    const regions = seededRegions.map((c) => c.region)
    // 0.1 s more per key: on a fast machine too, a worker that takes all twelve in one run is over its time.
    await sql`
      create function public.__flags_slow() returns trigger language plpgsql as $$
      begin perform pg_sleep(0.1); return null; end $$`
    await sql`
      create trigger __flags_slow after delete on sync_internal.sync_flag_queue
      for each statement execute function public.__flags_slow()`
    // Only the database times the worker's statement: a clock here would also count opening and commit.
    const stopped: string[] = []
    try {
      for (let run = 1; run <= 30; run++) {
        await sql
          .begin(async (tx) => {
            await tx`set local statement_timeout = '800ms'`
            await workerRun(tx as unknown as Db)
          })
          .catch((error: { code?: string }) => {
            if (error.code !== '57014') throw error
            stopped.push(`run ${run} was stopped at 800 ms`)
          })
        const [{ left }] = await sql<{ left: number }[]>`
          select count(*)::int as left from sync_internal.sync_flag_queue where region_fk = any(${regions})`
        if (left === 0) break
      }
    } finally {
      await sql`drop trigger __flags_slow on sync_internal.sync_flag_queue`
      await sql`drop function public.__flags_slow()`
    }
    const windows = await Promise.all(seededRegions.map((c) => windowOf(c.region, 'ascent')))

    expect(stopped).toEqual([])
    expect(windows.map((ids) => ids.length)).toEqual(seededRegions.map(() => 100))
  }, 120_000)

  it('applies a write committed while a run worked its key', async () => {
    const { ids, seeded: c } = await fullRegion()
    const late = holdOpen((tx) => ascentEvents(c, member, 1, { db: tx }))
    const [held] = await late.opened
    const [early] = await ascentEvents(c, member, 1)
    await workerRun()
    await late.commit()
    await workerRun()

    expect(await windowOf(c.region, 'ascent')).toEqual(sorted([...ids.slice(2), early, held]))
  })

  it('lets a key queued behind ten blocked ones settle within a few runs', async () => {
    // Ten held transactions: more than the test pool's two connections.
    const holders = postgres(process.env.DATABASE_URL ?? '', { max: 10, onnotice: () => {} })
    const blocked: { holder: ReturnType<typeof holdOpen>; seeded: SeededRegion }[] = []
    for (let i = 0; i < 10; i++) {
      const { ids, seeded: c } = await fullRegion()
      await ascentEvents(c, member, 1)
      // The row the run must unflag, held.
      const holder = holdOpen(
        (tx) => tx`select id from public.events where id = ${ids[0]} for update`,
        (body) => holders.begin((tx) => body(tx as unknown as Db)),
      )
      await holder.opened
      blocked.push({ holder, seeded: c })
    }
    const { ids, seeded: last } = await fullRegion()
    // Queued after the ten: fullRegion settled its own, so only this insert waits.
    const [added] = await ascentEvents(last, member, 1)
    let runs = 0
    try {
      for (; runs < 5; runs++) {
        await workerRun()
        if ((await windowOf(last.region, 'ascent')).length === 100) break
      }
    } finally {
      for (const { holder } of blocked) await holder.commit()
      await holders.end()
    }
    await settle(blocked.map(({ seeded: c }) => c.region))

    expect(runs).toBeLessThan(4)
    expect(await windowOf(last.region, 'ascent')).toEqual([...ids.slice(1), added])
    for (const { seeded: c } of blocked) expect(await windowOf(c.region, 'ascent')).toHaveLength(100)
  }, 60_000)

  it("settles a member's write within two runs while whole regions wait for a rebuild", async () => {
    const big = await seeded()
    await sql`
      insert into public.routes (name, block_fk, region_fk, created_by)
      select '__flags_many__', ${big.block}, ${big.region}, ${member.userId} from generate_series(1, 3000)`
    const { ids, seeded: c } = await fullRegion()
    // Over 3,000 rebuild keys, queued before the member's write.
    await sql`select sync_internal.enqueue_region(${big.region}::int)`
    const [added] = await ascentEvents(c, member, 1)
    const commenting = sql`
      insert into public.reactions (region_fk, event_fk, type, body, auth_user_fk, user_fk)
      values (${c.region}, ${added}, 'comment', 'during a run', ${member.authId}, ${member.userId})`
    await Promise.all([workerRun(), commenting])
    await workerRun()

    expect(await windowOf(c.region, 'ascent')).toEqual([...ids.slice(1), added])
    await settle([big.region])
  }, 120_000)

  describe('bulk writers wait behind members', () => {
    /** One connection, so a write after the bulk transaction runs on the connection that ran it. */
    let one: postgres.Sql
    beforeAll(() => {
      one = postgres(process.env.DATABASE_URL ?? '', { max: 1, onnotice: () => {} })
    })
    afterAll(() => one.end())
    const asDrizzle = (tx: postgres.TransactionSql) =>
      drizzle(Object.assign(tx, { options: one.options }) as unknown as postgres.Sql, { schema })

    /** After the bulk transaction: another member's write, then one on the bulk connection, each settled by one run. */
    async function othersSettle({
      ids,
      seeded: c,
    }: {
      ids: number[]
      seeded: SeededRegion
    }): Promise<[boolean, boolean]> {
      const [theirs] = await ascentEvents(c, member, 1)
      await workerRun()
      const first = (await windowOf(c.region, 'ascent')).join() === [...ids.slice(1), theirs].join()
      const [mine] = await one<{ id: number }[]>`
        insert into public.events (region_fk, ascent_fk, actor_fk, verb) values (${c.region}, ${c.ascent}, ${member.userId}, 'create')
        returning id`
      await workerRun()
      const second = (await windowOf(c.region, 'ascent')).join() === [...ids.slice(2), theirs, mine.id].join()
      return [first, second]
    }

    /** A region of 3,000 routes, each with its newest event. */
    async function bigRegion(owner: SeedUser): Promise<SeededRegion> {
      const big = await seeded(owner)
      await sql`
        with r as (
          insert into public.routes (name, block_fk, region_fk, created_by)
          select '__flags_bulk__', ${big.block}, ${big.region}, ${owner.userId} from generate_series(1, 3000)
          returning id)
        insert into public.events (region_fk, route_fk, actor_fk, verb) select ${big.region}, r.id, ${owner.userId}, 'create' from r`
      await settle([big.region])
      return big
    }

    it('lets another member settle within one run after an account deletion', async () => {
      const leaving = await createThrowawayUser('flags_bulk')
      try {
        const big = await bigRegion(leaving)
        const others = await fullRegion()
        await one.begin((tx) =>
          deleteAccountData(asDrizzle(tx), { authUserFk: leaving.authId, id: leaving.userId }, [big.region]),
        )

        expect(await othersSettle(others)).toEqual([true, true])
      } finally {
        await dropThrowawayUser(leaving)
      }
    }, 120_000)

    it('lets another member settle within one run after a guidebook import', async () => {
      const target = await seeded()
      const others = await fullRegion()
      const ops = parseOps({
        fp: {},
        ops: Array.from({ length: 1500 }, (_, i) => ({
          block: { id: target.block },
          description: null,
          first_ascent: [],
          first_ascent_year: null,
          grade: null,
          key: `r${i}`,
          name: `__flags_import_${i}__`,
          op: 'create_route',
          rating: null,
          tags: [],
        })),
        refs: [],
        source: 'syncFlags.server.test.ts',
      })
      await one.begin(async (tx) => {
        const preflight = new Preflight()
        await applyOps(tx as unknown as Tx, asDrizzle(tx), ops, {
          actor: member.userId,
          batch: `__flags_${target.region}__`,
          preflight,
          region: target.region,
        })
        expect(preflight.failures).toEqual([])
      })

      expect(await othersSettle(others)).toEqual([true, true])
      await settle([target.region])
    }, 120_000)
  })

  it('refuses every use of sync_internal to the API roles', async () => {
    const attempts = [
      'select * from sync_internal.sync_flag_queue',
      'insert into sync_internal.sync_flag_queue (region_fk) values (1)',
      'select * from sync_internal.latest_events',
      `insert into sync_internal.latest_events (object_type, object_id, event_fk) values ('area', 1, 1)`,
      'select sync_internal.process_sync_flag_queue()',
      'select sync_internal.enqueue_region(1)',
    ]
    const outcomes: string[] = []
    for (const role of ['anon', 'authenticated']) {
      for (const statement of attempts) {
        const outcome = await sql
          .begin(async (tx) => {
            await tx.unsafe(`set local role ${role}`)
            await tx.unsafe(statement)
            return 'allowed'
          })
          .catch((error: { code?: string }) => error.code ?? 'failed')
        outcomes.push(`${role}: ${statement} -> ${outcome}`)
      }
    }

    expect(outcomes.filter((outcome) => !outcome.endsWith('-> 42501'))).toEqual([])
  })

  it('alerts once an hour while a user key has waited over 2 minutes, never for a rebuild key', async () => {
    const cleanup = () =>
      POST({
        request: new Request('https://ci.example.com/api/tasks/cleanup', { method: 'POST' }),
        url: new URL('https://ci.example.com/api/tasks/cleanup'),
      } as never)
    const [{ id: region }] = await sql<{ id: number }[]>`select coalesce(max(id), 0) + 1000 as id from public.regions`
    await sql`delete from public.client_error_logs where error = ${SYNC_QUEUE_STUCK}`
    // Whatever earlier suites left queued, so only this test's keys are old.
    for (let run = 0; run < 500; run++) {
      const [{ left }] = await sql<{ left: number }[]>`select count(*)::int as left from sync_internal.sync_flag_queue`
      if (left === 0) break
      await workerRun()
    }
    alertAppAdmins.mockClear()
    try {
      await sql`
        insert into sync_internal.sync_flag_queue (region_fk, category, rebuild, queued_at)
        values (${region}, 'ascent', true, now() - interval '3 hours')`
      await cleanup()
      const forRebuild = alertAppAdmins.mock.calls.length
      await sql`
        insert into sync_internal.sync_flag_queue (region_fk, category, rebuild, queued_at)
        values (${region}, 'update', false, now() - interval '3 minutes')`
      await cleanup()
      await cleanup()

      expect([forRebuild, alertAppAdmins.mock.calls.length]).toEqual([0, 1])
    } finally {
      await sql`delete from sync_internal.sync_flag_queue where region_fk = ${region}`
    }
  })
})

/** A region with both categories past 100, edits naming areas, blocks and routes, a reorder and an import. */
async function mixedRegion(
  insert: (body: (tx: Db) => Promise<void>) => Promise<unknown> = (body) => body(sql),
): Promise<SeededRegion & { blocks: number[]; routes: number[] }> {
  const c = await seeded()
  const [{ id: block2 }] = await sql<{ id: number }[]>`
    insert into public.blocks (name, "order", area_fk, region_fk, created_by)
    values ('__flags_block2__', 1, ${c.area}, ${c.region}, ${member.userId}) returning id`
  // Named only by the reorder, which is older than the window: held through `latest` alone.
  const [{ id: block3 }] = await sql<{ id: number }[]>`
    insert into public.blocks (name, "order", area_fk, region_fk, created_by)
    values ('__flags_block3__', 2, ${c.area}, ${c.region}, ${member.userId}) returning id`
  const routes = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by)
    select '__flags_route_n__', ${block2}, ${c.region}, ${member.userId} from generate_series(1, 3) returning id`
  const allRoutes = [c.route, ...routes.map((r) => r.id)]
  await insert(async (tx) => {
    await tx`
      insert into public.events (region_fk, ascent_fk, actor_fk, verb, created_at)
      select ${c.region}, ${c.ascent}, ${member.userId}, case when g % 13 = 0 then 'remove' else 'create' end,
        now() - make_interval(secs => 1000 - g)
      from generate_series(1, 150) g`
    await tx`
      insert into public.events (region_fk, area_fk, block_fk, route_fk, actor_fk, verb, created_at)
      select ${c.region},
        case when g % 5 = 0 then ${c.area}::int end,
        case when g % 5 = 1 then (array[${c.block}::int, ${block2}::int])[1 + g % 2] end,
        case when g % 5 > 1 then (${allRoutes}::int[])[1 + g % 4] end,
        ${member.userId}, 'update', now() - make_interval(secs => 900 - g * 3)
      from generate_series(1, 130) g`
    // A reorder: the area's event, naming both blocks through its changes.
    await tx`
      with e as (
        insert into public.events (region_fk, area_fk, actor_fk, verb, created_at)
        values (${c.region}, ${c.area}, ${member.userId}, 'update', now() - interval '2000 seconds') returning id)
      insert into public.changes (region_fk, event_fk, column_name, old_value, new_value, block_fk)
      select ${c.region}, e.id, 'order:' || b, '0', '1', b from e, unnest(array[${c.block}::int, ${block2}::int, ${block3}::int]) b`
    // A bulk import of 20 route events, its head last.
    await tx`
      insert into public.events (region_fk, route_fk, actor_fk, verb, batch, batch_size, created_at)
      select ${c.region}, (${allRoutes}::int[])[1 + g % 4], ${member.userId}, 'create', ${`__flags_mixed_${c.region}__`},
        case when g = 20 then 20 end, now() - make_interval(secs => 40 - g)
      from generate_series(1, 20) g`
  })
  return { ...c, blocks: [c.block, block2, block3], routes: allRoutes }
}

/** Inserts with triggers off, as `split-region` and `purge-region` write, then the rebuild they must call. */
const triggersOff = <T>(body: (tx: Db) => Promise<T>): Promise<T> =>
  sql.begin(async (tx) => {
    await tx`set local session_replication_role = replica`
    return body(tx as unknown as Db)
  }) as Promise<T>

describe.skipIf(!reachable)('agreement with the server read', () => {
  it.each([
    ['as written', undefined],
    ['after rows written with triggers off and a rebuild', triggersOff],
  ] as const)("holds each category's window as listEvents reads it, %s", async (_, insert) => {
    const c = await mixedRegion(insert)
    if (insert != null) await sql`select sync_internal.enqueue_region(${c.region}::int)`
    await settle([c.region])

    for (const category of ['ascent', 'update'] as const) {
      expect(await windowOf(c.region, category)).toEqual(await serverWindow(c.region, category))
    }
  })

  it('repairs a wrong emoji or change mark under a correctly marked event in a rebuild', async () => {
    const { ids, seeded: c } = await fullRegion()
    const [{ id: windowed }] = await sql<{ id: number }[]>`
      insert into public.reactions (region_fk, event_fk, type, body, auth_user_fk, user_fk)
      values (${c.region}, ${ids[99]}, 'emoji', '🔥', ${member.authId}, ${member.userId}) returning id`
    await ascentEvents(c, member, 1)
    await settle([c.region])
    // ids[0] has left the window; its change still claims it, and the windowed emoji lost its mark.
    await triggersOff(async (tx) => {
      await tx`
        insert into public.changes (region_fk, event_fk, column_name, new_value, feed_recent)
        values (${c.region}, ${ids[0]}, 'grade', '7a', true)`
      await tx`update public.reactions set feed_recent = false where id = ${windowed}`
    })
    const held = await afterRebuild(c.region)

    expect(held.filter((row) => row.table === 'changes')).toEqual([])
    expect(held.filter((row) => row.table === 'reactions').map((row) => Number(row.data.nid))).toEqual([windowed])
  })

  it("repairs a change's latest mark under a correctly marked event outside the window in a rebuild", async () => {
    const c = await seeded()
    const event = async (column: 'area_fk' | 'block_fk', id: number, ago: number) => {
      const [row] = await sql<{ id: number }[]>`
        insert into public.events (region_fk, actor_fk, verb, ${sql(column)}, created_at)
        values (${c.region}, ${member.userId}, 'update', ${id}, now() - make_interval(secs => ${ago}::int)) returning id`
      return row.id
    }
    const areaNewest = await event('area_fk', c.area, 5000)
    const blockOlder = await event('block_fk', c.block, 6000)
    await event('block_fk', c.block, 4000)
    // 100 newer edits naming no area, block or route push both out of the window.
    await sql`
      insert into public.events (region_fk, ascent_fk, actor_fk, verb, created_at)
      select ${c.region}, ${c.ascent}, ${member.userId}, 'remove', now() - make_interval(secs => 100 - g)
      from generate_series(1, 100) g`
    await settle([c.region])
    // The area's newest event gains a change naming the route, unmarked; an older block event's change claims `latest`.
    const [{ id: naming }] = await triggersOff(async (tx) => {
      await tx`
        insert into public.changes (region_fk, event_fk, column_name, new_value, latest)
        values (${c.region}, ${blockOlder}, 'name', 'x', true)`
      return tx<{ id: number }[]>`
        insert into public.changes (region_fk, event_fk, column_name, new_value, route_fk)
        values (${c.region}, ${areaNewest}, 'order', '1', ${c.route}) returning id`
    })
    const held = await afterRebuild(c.region)

    expect(held.filter((row) => row.table === 'changes').map((row) => Number(row.data.id))).toEqual([naming])
  })
})

describe.skipIf(!reachable)('the newest event of every area, block and route, against the server read', () => {
  /** What a device would show as an object's newest: held events about it or whose held changes name it. */
  function heldNewest(held: Held[], column: 'area_fk' | 'block_fk' | 'route_fk', id: number): number | undefined {
    const named = new Set(
      held
        .filter((row) => row.table === 'changes' && Number(row.data[column]) === id)
        .map((row) => Number(row.data.event_fk)),
    )
    return held
      .filter((row) => row.table === 'events' && (Number(row.data[column]) === id || named.has(Number(row.data.id))))
      .sort(
        (a, b) =>
          Date.parse(String(b.data.created_at)) - Date.parse(String(a.data.created_at)) ||
          Number(b.data.id) - Number(a.data.id),
      )
      .map((row) => Number(row.data.id))[0]
  }

  async function expectNewestAgrees(c: Awaited<ReturnType<typeof mixedRegion>>) {
    const held = await holdingsOf(member.authId, [c.region])
    const ctx = { authUserId: member.authId, pageState: await getUserPermissions(member.authId) }
    const objects = [
      ...[c.area].map((id) => ['area', id] as const),
      ...c.blocks.map((id) => ['block', id] as const),
      ...c.routes.map((id) => ['route', id] as const),
    ]
    for (const [type, id] of objects) {
      const [server] = (await zero.run(
        queries.listEvents.fn({ args: { limit: 1, scope: { id, type } }, ctx }) as never,
      )) as { id: number }[]
      expect([type, id, heldNewest(held, `${type}_fk`, id)]).toEqual([type, id, server?.id])
    }
  }

  it('holds as newest what an entity log lists first', async () => {
    const c = await mixedRegion()
    await settle([c.region])
    await expectNewestAgrees(c)
  })

  it('agrees on the newest after rows written with triggers off and a rebuild', async () => {
    const c = await mixedRegion(triggersOff)
    await sql`select sync_internal.enqueue_region(${c.region}::int)`
    await settle([c.region])
    await expectNewestAgrees(c)
  })
})
