/**
 * Shared by the sync flag suites: the worker run as pg_cron would make it, and the rows a window needs.
 * The throwaway stack has no pg_cron, and on the shared dev DB the cron job may take a run first, so `settle`
 * loops until the regions' keys are gone rather than trusting one call.
 */
import { sql, type SeedUser } from '$lib/infra/db/connection/testDb'

/** The pool, or one connection or transaction of it. */
export type Db = typeof sql

/** A region with one member and one area, block, route and ascent to hang events off. */
export interface SeededRegion {
  area: number
  ascent: number
  block: number
  region: number
  route: number
}

/** Runs `inside` in a transaction (`begin`'s, else the pool's) and holds its commit until `commit` is called. */
export function holdOpen<T, Tx = Db>(
  inside: (tx: Tx) => Promise<T>,
  begin: (body: (tx: Tx) => Promise<void>) => Promise<unknown> = (body) => sql.begin((tx) => body(tx as unknown as Tx)),
): { commit: () => Promise<void>; opened: Promise<T> } {
  let release = () => {}
  const gate = new Promise<void>((resolve) => (release = resolve))
  let open = (_: T) => {}
  const opened = new Promise<T>((resolve) => (open = resolve))
  const done = begin(async (tx) => {
    open(await inside(tx))
    await gate
  })
  const failed = done.then(() => {
    throw new Error('the transaction ended before it opened')
  })
  return {
    commit: async () => {
      release()
      await done
    },
    opened: Promise.race([opened, failed]),
  }
}

export async function seedFeedRegion(name: string, member: SeedUser, role = 'region_user'): Promise<SeededRegion> {
  const [{ id: region }] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by, max_members) values (${name}, ${member.userId}, 10) returning id`
  await sql`
    insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
    values (${region}, ${role}, true, ${member.authId}, ${member.userId})`
  const [{ id: area }] = await sql<{ id: number }[]>`
    insert into public.areas (name, region_fk, created_by) values ('__flags_area__', ${region}, ${member.userId})
    returning id`
  const [{ id: block }] = await sql<{ id: number }[]>`
    insert into public.blocks (name, "order", area_fk, region_fk, created_by)
    values ('__flags_block__', 0, ${area}, ${region}, ${member.userId}) returning id`
  const [{ id: route }] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by)
    values ('__flags_route__', ${block}, ${region}, ${member.userId}) returning id`
  const [{ id: ascent }] = await sql<{ id: number }[]>`
    insert into public.ascents (region_fk, created_by, route_fk, type)
    values (${region}, ${member.userId}, ${route}, 'flash') returning id`
  return { area, ascent, block, region, route }
}

/** Runs the worker until nothing queued for these regions is left. */
export async function settle(regions: number[]): Promise<void> {
  for (let run = 0; run < 50; run++) {
    await workerRun()
    const [{ left }] = await sql<{ left: number }[]>`
      select count(*)::int as left from sync_internal.sync_flag_queue where region_fk = any(${regions})`
    if (left === 0) return
  }
  throw new Error(`the sync flag queue did not drain for regions ${regions.join(', ')}`)
}

/** One worker run, as the cron command makes it; returns how many keys it handled. */
export async function workerRun(db: Db = sql): Promise<number> {
  const [row] = await db<{ done: number }[]>`select sync_internal.process_sync_flag_queue() as done`
  return row.done
}

/** Every table a seeded region's rows live in, children first. */
const SEEDED_REGION_TABLES = [
  'notifications',
  'reactions',
  'changes',
  'events',
  'ascents',
  'routes',
  'blocks',
  'areas',
  'region_members',
] as const

/**
 * `count` ascent events in one statement, oldest first, each a second apart and ending `endsAgo` seconds ago.
 * Returns their ids oldest first.
 */
export async function ascentEvents(
  seeded: SeededRegion,
  actor: SeedUser,
  count: number,
  { db = sql, endsAgo = 0 }: { db?: Db; endsAgo?: number } = {},
): Promise<number[]> {
  const rows = await db<{ id: number }[]>`
    insert into public.events (region_fk, ascent_fk, actor_fk, verb, created_at)
    select ${seeded.region}, ${seeded.ascent}, ${actor.userId}, 'create',
      now() - make_interval(secs => ${endsAgo}::int + ${count}::int - g)
    from generate_series(1, ${count}::int) g
    order by g
    returning id`
  return rows.map((row) => row.id)
}

export async function dropSeededRegions(names: string[]): Promise<void> {
  const regions = sql`(select id from public.regions where name = any(${names}))`
  for (const table of SEEDED_REGION_TABLES)
    await sql`delete from ${sql('public.' + table)} where region_fk in ${regions}`
  await sql`delete from public.regions where name = any(${names})`
}
