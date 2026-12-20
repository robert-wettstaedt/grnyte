import { seedEventRegion, zero } from '$lib/entities/feed/event/emit/testContext'
import type { CommentListItem } from '$lib/entities/feed/reaction/model/dto'
import { toComment, type ReactionRow } from '$lib/entities/feed/reaction/model/mapper'
/**
 * A thread on the device against the server's `listComments`: real writes on the throwaway DB, what a member holding
 * the event's `thread` subscription would hold loaded into a Node PowerSync database, both answers through `toComment`.
 */
import { createThrowawayUser, dropThrowawayUser, reachable, sql, type SeedUser } from '$lib/infra/db/connection/testDb'
import { queries } from '$lib/sync/zero/query/queries'
import { appSchema } from '@grnyte/shared/powersync/schema'
import * as statements from '@grnyte/shared/powersync/sql'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { loadDevice } from '../evaluate.server'
import { threadAnswer, type ThreadRow } from '../shape/commentRows'

type Region = NonNullable<Awaited<ReturnType<typeof seedEventRegion>>>

let dir: string
let db: PowerSyncDatabase
let region: Region
let other: SeedUser
let eventId: number

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-comments-'))
  db = new PowerSyncDatabase({
    database: { dbFilename: 'comments.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: appSchema,
  })
  await db.waitForReady()
  if (!reachable) return
  region = (await seedEventRegion('comments_device'))!
  other = await createThrowawayUser('comments_other')
  await sql`
    insert into public.region_members (region_fk, role, is_active, auth_user_fk, user_fk)
    values (${region.regionId}, 'region_user', true, ${other.authId}, ${other.userId})`
  ;[{ id: eventId }] = await sql<{ id: number }[]>`
    select id from public.events where region_fk = ${region.regionId} and route_fk = ${region.routeId} limit 1`
}, 120_000)

afterAll(async () => {
  await db?.close()
  rmSync(dir, { force: true, recursive: true })
  if (reachable) {
    await sql`delete from public.reactions where region_fk = ${region.regionId}`
    await sql`delete from public.region_members where user_fk = ${other.userId}`
    await region.drop()
    await dropThrowawayUser(other)
  }
  await sql.end()
}, 120_000)

/** Loads what the member would hold with `event`'s thread open, replacing what the device held. */
async function syncDevice(event: number): Promise<void> {
  const thread = { thread: [{ opaque_id: 1, parameters: { event_id: event }, priorityOverride: null }] }
  await loadDevice(db, region.ctx.authUserId, (table) => sql`select * from ${sql('public.' + table)}`, thread)
}

// `reactions.created_at` keeps microseconds, which every PowerSync read cuts to ms (`rows.ts`, `ms`).
const toMs = (item: CommentListItem): CommentListItem => ({
  ...item,
  createdAt: Math.floor(item.createdAt),
  replies: item.replies.map(toMs),
})

async function device(event: number, limit = 30): Promise<CommentListItem[]> {
  const rows = await db.getAll<ThreadRow>(statements.COMMENTS_SQL, [event])
  return threadAnswer(rows, limit, region.memberId).comments
}

/** Inserts a reaction `secondsAgo` old and returns its id. */
async function react(
  type: 'comment' | 'emoji',
  body: string,
  opts: { by?: number; deleted?: boolean; parent?: number; secondsAgo: number },
): Promise<number> {
  const [{ id }] = await sql<{ id: number }[]>`
    insert into public.reactions (event_fk, region_fk, user_fk, type, body, parent_fk, created_at, deleted_at)
    values (${eventId}, ${region.regionId}, ${opts.by ?? region.memberId}, ${type}, ${body}, ${opts.parent ?? null},
      now() - make_interval(secs => ${opts.secondsAgo}), ${opts.deleted === true ? sql`now()` : null})
    returning id`
  return id
}

async function server(event: number, limit = 30): Promise<CommentListItem[]> {
  const rows = (await zero.run(
    queries.listComments.fn({ args: { eventId: event, limit }, ctx: region.ctx }) as never,
  )) as ReactionRow[]
  return rows.map((row) => toMs(toComment(row, region.memberId))).reverse()
}

describe.skipIf(!reachable)('a thread on the device', () => {
  beforeAll(async () => {
    const first = await react('comment', 'First', { secondsAgo: 60 })
    const second = await react('comment', 'Second', { by: other.userId, secondsAgo: 50 })
    const reply = await react('comment', 'Reply', { by: other.userId, parent: first, secondsAgo: 40 })
    await react('comment', 'Later reply', { parent: first, secondsAgo: 30 })
    await react('emoji', '🔥', { by: other.userId, parent: first, secondsAgo: 20 })
    await react('emoji', '👍', { parent: reply, secondsAgo: 10 })
    await react('emoji', '🙌', { parent: second, secondsAgo: 5 })
    await syncDevice(eventId)
  })

  it('reads the first page as the server does: replies and emoji on comments and replies, in order', async () => {
    const ours = await device(eventId)
    expect(ours.map((comment) => comment.body)).toEqual(['First', 'Second'])
    expect(ours[0]!.replies.map((reply) => reply.body)).toEqual(['Reply', 'Later reply'])
    expect(ours[0]!.replies[0]!.uuid).toMatch(/^[0-9a-f-]{36}$/)
    expect(ours).toEqual(await server(eventId))
  })
})

describe.skipIf(!reachable)('removed comments and emoji on the device', () => {
  let removed: number
  let bare: number

  beforeAll(async () => {
    ;[{ id: removed }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, actor_fk, verb, block_fk)
      select ${region.regionId}, ${region.memberId}, 'update', id from public.blocks where region_fk = ${region.regionId}
      limit 1 returning id`
    const held = async (type: 'comment' | 'emoji', body: string, opts: Parameters<typeof react>[2]) => {
      const [{ id }] = await sql<{ id: number }[]>`
        insert into public.reactions (event_fk, region_fk, user_fk, type, body, parent_fk, created_at, deleted_at, removed_by)
        values (${removed}, ${region.regionId}, ${opts.by ?? region.memberId}, ${type}, ${body}, ${opts.parent ?? null},
          now() - make_interval(secs => ${opts.secondsAgo}), ${opts.deleted === true ? sql`now()` : null},
          ${opts.deleted === true && type === 'comment' ? 'author' : null})
        returning id`
      return id
    }
    // A removed root held by a live reply, one held only by a removed reply, one with nothing, a removed reply under a
    // live root, a withdrawn emoji, and the event's own emoji, which `feed` syncs beside the thread.
    const kept = await held('comment', 'Kept', { deleted: true, secondsAgo: 60 })
    await held('comment', 'Live reply', { by: other.userId, parent: kept, secondsAgo: 55 })
    const dropped = await held('comment', 'Dropped', { deleted: true, secondsAgo: 50 })
    await held('comment', 'Removed reply', { deleted: true, parent: dropped, secondsAgo: 45 })
    await held('comment', 'Alone', { deleted: true, secondsAgo: 40 })
    const live = await held('comment', 'Live', { secondsAgo: 30 })
    await held('comment', 'Gone reply', { deleted: true, parent: live, secondsAgo: 25 })
    await held('emoji', '🔥', { deleted: true, parent: live, secondsAgo: 20 })
    await held('emoji', '👍', { by: other.userId, secondsAgo: 10 })
    await sql`update public.events set feed_recent = true where id = ${removed}`
    ;[{ id: bare }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, actor_fk, verb, route_fk, feed_recent)
      values (${region.regionId}, ${region.memberId}, 'update', ${region.routeId}, true) returning id`
    await syncDevice(removed)
  })

  it('shows a removed root only while a live reply holds it, and no removed reply or withdrawn emoji', async () => {
    const ours = await device(removed)
    expect(ours.map((comment) => [comment.body, comment.removedBy, comment.replies.map((r) => r.body)])).toEqual([
      ['', 'author', ['Live reply']],
      ['Live', undefined, []],
    ])
    expect(ours[1]!.reactions).toEqual([])
    expect(ours).toEqual(await server(removed))
  })

  it('answers the count of a held event with no comments, and none for an event it does not hold', async () => {
    const answer = async (event: number) =>
      threadAnswer(await db.getAll<ThreadRow>(statements.COMMENTS_SQL, [event]), 30, region.memberId)
    expect(await answer(bare)).toEqual({ comments: [], count: 0 })
    expect(await answer(-1)).toEqual({ comments: [], count: null })
    expect(await server(bare)).toEqual([])
  })
})

describe.skipIf(!reachable)('paging a long thread on the device', () => {
  let long: number

  beforeAll(async () => {
    ;[{ id: long }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, actor_fk, verb, area_fk) values (${region.regionId}, ${region.memberId}, 'update', ${region.areaId})
      returning id`
    // 31 roots, two of them written in the same instant, so the id breaks the tie.
    await sql`
      insert into public.reactions (event_fk, region_fk, user_fk, type, body, created_at)
      select ${long}, ${region.regionId}, ${region.memberId}, 'comment', 'Comment ' || g,
        now() - make_interval(secs => greatest(g, 2))
      from generate_series(1, 31) g`
    await syncDevice(long)
  })

  it('cuts the newest 30 and the 60 after "load earlier" as the server pages', async () => {
    const page = await device(long, 30)
    expect(page).toHaveLength(30)
    expect(page).toEqual(await server(long, 30))
    expect(await device(long, 60)).toEqual(await server(long, 60))
  })
})
