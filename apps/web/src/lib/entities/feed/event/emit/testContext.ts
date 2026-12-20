/**
 * The database-backed context both event suites need: a region of their own holding one event of
 * every shape the read path branches on, and a member reading it with real permissions.
 *
 * Not in `fixture.ts`, which is pure data that Storybook imports and so must stay free of
 * `postgres`. Vitest isolates modules per file, so each suite still owns its pool.
 */
import { dropGuidebookRegion, reachable, seedRegion, sql } from '$lib/infra/db/connection/testDb'
import { getUserPermissions } from '$lib/infra/hooks/auth.server'
import type { QueryContext } from '$lib/sync/zero/query/permissions'
import { schema } from '$lib/sync/zero/zql-schema'
import { zeroPostgresJS } from '@rocicorp/zero/server/adapters/postgresjs'

/** `authUserId` narrowed to a string, because `regionMemberCan` refuses an anonymous context. */
export type EventQueryContext = Omit<QueryContext, 'authUserId'> & { authUserId: string }

/** The cast `tenancy.test.ts` uses: the postgres.js generic does not line up with what Zero's
 *  adapter declares, and the mismatch is nominal. */
export const zero = zeroPostgresJS(schema, sql as unknown as Parameters<typeof zeroPostgresJS>[1])

interface EventRegion {
  areaId: number
  ctx: EventQueryContext
  /** The seeded rows' teardown; events and changes go with the region. */
  drop: () => Promise<void>
  fileId: string
  memberId: number
  regionId: number
  routeId: number
}

/**
 * Seeds the region: area > block > route (plus a soft-deleted route) > ascent > file, and an event
 * on each with change rows on the route's. Inserted newest first, so ids run against time as the
 * backfill left them in production. `undefined` without a database, which is what the suites skip on.
 */
export async function seedEventRegion(label: string): Promise<EventRegion | undefined> {
  if (!reachable) return undefined

  const { regionId, user } = await seedRegion(`__events_${label}_region__`)
  const by = user.userId
  const [{ id: areaId }] = await sql<{ id: number }[]>`
    insert into public.areas (name, region_fk, created_by) values ('Area', ${regionId}, ${by}) returning id`
  const [{ id: blockId }] = await sql<{ id: number }[]>`
    insert into public.blocks (name, region_fk, created_by, "order", area_fk)
    values ('Block', ${regionId}, ${by}, 0, ${areaId}) returning id`
  const [{ id: routeId }, { id: goneId }] = await sql<{ id: number }[]>`
    insert into public.routes (name, region_fk, created_by, block_fk, deleted_at)
    values ('Route', ${regionId}, ${by}, ${blockId}, null), ('Gone', ${regionId}, ${by}, ${blockId}, now())
    returning id`
  const [{ id: ascentId }] = await sql<{ id: number }[]>`
    insert into public.ascents (region_fk, created_by, type, route_fk)
    values (${regionId}, ${by}, 'flash', ${routeId}) returning id`
  const fileId = `zevents${crypto.randomUUID().replaceAll('-', '').slice(0, 17)}`
  await sql`
    insert into public.files (id, region_fk, path, ascent_fk, created_by)
    values (${fileId}, ${regionId}, '/user-content/x.jpg', ${ascentId}, ${by})`

  // [minutes ago, verb, object column, object id], newest first.
  const shapes = [
    [1, 'update', 'route_fk', goneId],
    [2, 'add', 'file_fk', fileId],
    [3, 'remove', 'ascent_fk', ascentId],
    [4, 'add', 'ascent_fk', ascentId],
    [5, 'create', 'route_fk', routeId],
    [6, 'update', 'block_fk', blockId],
    [7, 'update', 'area_fk', areaId],
  ] as const
  let routeEvent = 0
  for (const [ago, verb, column, id] of shapes) {
    const [event] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, actor_fk, verb, ${sql(column)}, created_at)
      values (${regionId}, ${by}, ${verb}, ${id}, now() - make_interval(mins => ${ago})) returning id`
    if (column === 'route_fk' && id === routeId) routeEvent = event.id
  }
  await sql`
    insert into public.changes (event_fk, region_fk, column_name, old_value, new_value)
    values (${routeEvent}, ${regionId}, 'name', 'Old', 'Route'), (${routeEvent}, ${regionId}, 'grade', '5', '6')`

  return {
    areaId,
    ctx: { authUserId: user.authId, pageState: await getUserPermissions(user.authId) },
    drop: async () => {
      await sql`delete from public.files where region_fk = ${regionId}`
      await sql`delete from public.ascents where region_fk = ${regionId}`
      await dropGuidebookRegion(regionId)
    },
    fileId,
    memberId: by,
    regionId,
    routeId,
  }
}
