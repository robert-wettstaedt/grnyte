import { storedDevice, storeDevice, storeEndedDevice } from '$lib/entities/feed/notification/push/device/tokens.fixture'
import { notifyOutOfBand } from '$lib/entities/feed/notification/write/notification.server'
/**
 * A membership mail that could go out next time holds its row for the next run, for a day; one
 * that never will is stamped at once, like a sent one.
 */
import {
  createThrowawayUser,
  dropThrowawayUser,
  reachable,
  seedRegion,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import type { SendOutcome } from '$lib/infra/email/delivery/send.server'
import type { PushPayload } from '@grnyte/shared/push/payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from './+server'

let removed: SeedUser
let outcome: 'throw' | SendOutcome = 'sent'
const mailedTo: string[] = []
const mailOptions: unknown[] = []
const logged: string[] = []
vi.mock('$lib/infra/logging/failure.server', () => ({
  logServerFailure: async (_source: string, message: string) => {
    logged.push(message)
  },
}))
// Anyone else's due row answers `retry`, so a run against a shared database leaves it alone.
vi.mock('$lib/infra/email/delivery/send.server', () => ({
  sendEmailOutcome: async ({ to }: { to: string }, options: unknown) => {
    if (to !== removed.email) return 'retry'
    mailedTo.push(to)
    mailOptions.push(options)
    if (outcome === 'throw') throw new Error('template fault')
    return outcome
  },
}))
// Push off unless a case turns it on: then there is no digest and no push pass, and a run stamps
// only the mailed rows. One file, because tests in it run in turn and a run claims every due row.
let pushOn = false
let appOn = false
const pushes: { payload: PushPayload; userFk: number }[] = []
vi.mock('$lib/entities/feed/notification/push/deliver.server', async (importOriginal) => {
  const real = await importOriginal<typeof import('$lib/entities/feed/notification/push/deliver.server')>()
  return {
    ...real,
    deliver: async (_recipients: unknown, userFk: number, payload: PushPayload) => {
      pushes.push({ payload, userFk })
      return true
    },
    pushTransports: () => ({ apns: appOn, fcm: appOn, webpush: pushOn }),
  }
})
// The scan limits, lowered per case so a small backlog can exceed them.
let scanLimit = 1000
let digestLimit = 500
vi.mock('$lib/entities/feed/notification/push/push', async (importOriginal) => {
  const real = await importOriginal<typeof import('$lib/entities/feed/notification/push/push')>()
  return Object.defineProperties(
    { ...real },
    {
      DIGEST_SCAN_LIMIT: { enumerable: true, get: () => digestLimit },
      DIRECTED_SCAN_LIMIT: { enumerable: true, get: () => scanLimit },
    },
  )
})
// How many events each digest counted, in order, and which.
const digestCounts: number[] = []
const digestIds: number[][] = []
vi.mock('$lib/entities/feed/notification/digest/digest.server', async (importOriginal) => {
  const real = await importOriginal<typeof import('$lib/entities/feed/notification/digest/digest.server')>()
  return {
    ...real,
    digestCopy: (events: Parameters<typeof real.digestCopy>[0], ...rest: unknown[]) => {
      digestCounts.push(events.length)
      digestIds.push(events.map((event) => event.id))
      return (real.digestCopy as (...args: unknown[]) => ReturnType<typeof real.digestCopy>)(events, ...rest)
    },
  }
})
// Holds each run's first query (the read of due rows) until both runs have made it, so the two
// genuinely read the same rows before either claims: the overlap a claim exists for.
let barrier: null | { arrived: number; open: () => void; opened: Promise<void> } = null
vi.mock('$lib/infra/db/connection/pinned.server', async (importOriginal) => {
  const real = await importOriginal<typeof import('$lib/infra/db/connection/pinned.server')>()
  return {
    ...real,
    pinnedTx: (async (body) => {
      const result = await real.pinnedTx(body)
      if (barrier != null && barrier.arrived < 2) {
        barrier.arrived += 1
        if (barrier.arrived === 2) barrier.open()
        await barrier.opened
      }
      return result
    }) as typeof real.pinnedTx,
  }
})
vi.mock('$lib/entities/feed/notification/alerts/errorAlert.server', () => ({ alertOnNewErrors: async () => 0 }))
vi.mock('$lib/infra/remote/access/cron.server', () => ({ isCronAuthorized: () => true }))

let regionId = 0
let actor: SeedUser

const run = () =>
  POST({
    request: new Request('http://localhost/api/tasks/notifications', { method: 'POST' }),
    url: new URL('http://localhost/api/tasks/notifications'),
  } as never)

/** The fixture row, backdated past the debounce by `ageMs`. */
const seedRow = async (ageMs: number) => {
  await sql`delete from public.notifications where region_fk = ${regionId}`
  await notifyOutOfBand({
    actorFk: actor.userId,
    regionFk: regionId,
    sourceType: 'membership_removed',
    userFk: removed.userId,
  })
  await sql`update public.notifications set created_at = now() - make_interval(secs => ${ageMs / 1000})
    where region_fk = ${regionId}`
}

const pushedAt = async () =>
  (await sql<{ pushed_at: Date | null }[]>`select pushed_at from public.notifications where region_fk = ${regionId}`)[0]
    ?.pushed_at

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedRegion('__task_notifications_region__', 'region_admin')
  regionId = seeded.regionId
  actor = seeded.user
  removed = await createThrowawayUser('task_notifications')
})

beforeEach(() => {
  mailedTo.length = 0
  mailOptions.length = 0
  logged.length = 0
})

afterAll(async () => {
  if (!reachable) return
  await sql`delete from public.notifications where region_fk = ${regionId}`
  await sql`delete from public.region_members where region_fk = ${regionId}`
  await sql`delete from public.regions where id = ${regionId}`
  await dropThrowawayUser(removed)
})

describe.skipIf(!reachable)('POST /api/tasks/notifications, membership mail', () => {
  it('stamps a row whose mail went out', async () => {
    outcome = 'sent'
    await seedRow(10 * 60 * 1000)
    await run()
    expect(mailedTo).toEqual([removed.email])
    expect(await pushedAt()).toBeInstanceOf(Date)
  })

  it('stamps a row whose mail can never go out, rather than retrying it all day', async () => {
    outcome = 'failed'
    await seedRow(10 * 60 * 1000)
    await run()
    expect(mailedTo).toEqual([removed.email])
    expect(await pushedAt()).toBeInstanceOf(Date)
  })

  it('stamps a row whose mail threw, since a code fault would only repeat', async () => {
    outcome = 'throw'
    await seedRow(10 * 60 * 1000)
    await run()
    expect(await pushedAt()).toBeInstanceOf(Date)
  })

  it('leaves a row whose mail could go out next time for the next run', async () => {
    outcome = 'retry'
    await seedRow(10 * 60 * 1000)
    await run()
    expect(mailedTo).toEqual([removed.email])
    expect(await pushedAt()).toBeNull()
    // Quiet while it retries, so a day of ticks is not a day of log rows.
    expect(mailOptions).toEqual([{ quietRetry: true }])
    expect(logged.filter((line) => line.startsWith('gave up'))).toEqual([])
  })

  it('works through a backlog larger than one claim slice', async () => {
    outcome = 'sent'
    await sql`delete from public.notifications where region_fk = ${regionId}`
    // 150 rows past the debounce, kept distinct by an event each (it is part of the source key).
    await sql`
      with e as (
        insert into public.events (region_fk, actor_fk, verb, subject_fk)
        select ${regionId}, ${actor.userId}, 'remove', ${removed.userId} from generate_series(1, 150)
        returning id
      )
      insert into public.notifications (actor_fk, auth_user_fk, region_fk, source_type, user_fk, event_fk, created_at)
      select ${actor.userId}, ${removed.authId}, ${regionId}, 'membership_removed', ${removed.userId}, e.id,
        now() - interval '10 minutes'
      from e`

    await run()

    expect(mailedTo).toHaveLength(150)
    const [{ left }] = await sql<{ left: number }[]>`
      select count(*)::int as left from public.notifications where region_fk = ${regionId} and pushed_at is null`
    expect(left).toBe(0)
    await sql`delete from public.notifications where region_fk = ${regionId}`
    await sql`delete from public.events where region_fk = ${regionId} and verb = 'remove'`
  })

  it('reports how many directed pushes it sent', async () => {
    outcome = 'sent'
    pushOn = true
    await sql`delete from public.notifications where region_fk = ${regionId}`
    await sql`
      with e as (
        insert into public.events (region_fk, actor_fk, verb, subject_fk)
        select ${regionId}, ${actor.userId}, 'remove', ${removed.userId} from generate_series(1, 3)
        returning id
      )
      insert into public.notifications (actor_fk, auth_user_fk, region_fk, source_type, user_fk, event_fk, created_at)
      select ${actor.userId}, ${removed.authId}, ${regionId}, 'membership_removed', ${removed.userId}, e.id,
        now() - interval '10 minutes'
      from e`
    try {
      const body = (await (await run()).json()) as { directed: number }
      expect(body.directed).toBe(3)
    } finally {
      pushOn = false
      await sql`delete from public.notifications where region_fk = ${regionId}`
      await sql`delete from public.events where region_fk = ${regionId} and verb = 'remove'`
    }
  })

  it('reads at most the scan limit per run, oldest first, leaving fresh rows unread by the run', async () => {
    outcome = 'sent'
    scanLimit = 120
    await sql`delete from public.notifications where region_fk = ${regionId}`
    // 150 due rows, one second apart so "oldest" is well defined, plus one inside the debounce.
    await sql`
      with e as (
        insert into public.events (region_fk, actor_fk, verb, subject_fk)
        select ${regionId}, ${actor.userId}, 'remove', ${removed.userId} from generate_series(1, 151)
        returning id
      ), numbered as (select id, row_number() over (order by id) as n from e)
      insert into public.notifications (actor_fk, auth_user_fk, region_fk, source_type, user_fk, event_fk, created_at)
      select ${actor.userId}, ${removed.authId}, ${regionId}, 'membership_removed', ${removed.userId}, id,
        case when n = 151 then now() else now() - interval '10 minutes' + make_interval(secs => n) end
      from numbered`

    try {
      await run()
      expect(mailedTo).toHaveLength(120)
      // The fresh row holds the time of the insert; the clock has moved on by however long the run took.
      const [left] = await sql<{ n: number; newest: number }[]>`
        select count(*)::int as n,
          count(*) filter (where created_at < inserted_at - interval '10 minutes' + interval '120500 milliseconds')::int as newest
        from (
          select created_at, max(created_at) over () as inserted_at
          from public.notifications where region_fk = ${regionId} and pushed_at is null
        ) as unread`
      expect(left.n).toBe(31)
      // The 120 oldest went; nothing older than the 121st is left behind.
      expect(left.newest).toBe(0)

      // The next run drains the rest of what is due and still skips the fresh row.
      mailedTo.length = 0
      await run()
      expect(mailedTo).toHaveLength(30)
    } finally {
      scanLimit = 1000
      await sql`delete from public.notifications where region_fk = ${regionId}`
      await sql`delete from public.events where region_fk = ${regionId} and verb = 'remove'`
    }
  })

  it('mails a row once when two runs overlap', async () => {
    outcome = 'sent'
    await seedRow(10 * 60 * 1000)
    let open = () => {}
    const opened = new Promise<void>((resolve) => (open = resolve))
    barrier = { arrived: 0, open, opened }
    await Promise.all([run(), run()]).finally(() => (barrier = null))
    expect(mailedTo).toEqual([removed.email])
    expect(await pushedAt()).toBeInstanceOf(Date)
  })

  it('gives up after a day, logging that once, so an outage cannot keep a row forever', async () => {
    outcome = 'retry'
    await seedRow(25 * 60 * 60 * 1000)
    await run()
    expect(await pushedAt()).toBeInstanceOf(Date)
    expect(logged.filter((line) => line.startsWith('gave up'))).toHaveLength(1)
  })
})

describe.skipIf(!reachable)('POST /api/tasks/notifications, digest', () => {
  let reader: SeedUser

  beforeAll(async () => {
    if (!reachable) return
    reader = await createThrowawayUser('task_notifications_digest')
    await sql`
      insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
      values (${regionId}, ${reader.userId}, ${reader.authId}, 'region_user', true)`
    await sql`
      insert into public.user_settings (auth_user_fk, user_fk, pushed_up_to_event_at, notify_guidebook_edits)
      values (${reader.authId}, ${reader.userId}, now() - interval '1 hour', true)`
    await sql`
      insert into public.push_subscriptions (auth_user_fk, user_fk, endpoint, p256dh, auth)
      values (${reader.authId}, ${reader.userId}, 'https://push.example.test/digest-overlap', 'key', 'secret')`
    const [area] = await sql<{ id: number }[]>`
      insert into public.areas (name, type, region_fk, created_by)
      values ('__task_notifications_area__', 'sector', ${regionId}, ${actor.userId}) returning id`
    const [block] = await sql<{ id: number }[]>`
      insert into public.blocks (name, area_fk, region_fk, created_by, "order")
      values ('__task_notifications_block__', ${area.id}, ${regionId}, ${actor.userId}, 0) returning id`
    const [route] = await sql<{ id: number }[]>`
      insert into public.routes (name, block_fk, region_fk, created_by)
      values ('__task_notifications_route__', ${block.id}, ${regionId}, ${actor.userId}) returning id`
    // Past the quiet period, so the digest is due on the first run.
    await sql`
      insert into public.events (region_fk, actor_fk, verb, route_fk, created_at)
      values (${regionId}, ${actor.userId}, 'create', ${route.id}, now() - interval '30 minutes')`
  })

  afterAll(async () => {
    if (!reachable) return
    pushOn = false
    await sql`delete from public.events where region_fk = ${regionId}`
    await sql`delete from public.routes where region_fk = ${regionId}`
    await sql`delete from public.blocks where region_fk = ${regionId}`
    await sql`delete from public.areas where region_fk = ${regionId}`
    await sql`delete from public.push_subscriptions where user_fk = ${reader.userId}`
    await sql`delete from public.user_settings where user_fk = ${reader.userId}`
    await sql`delete from public.region_members where user_fk = ${reader.userId}`
    await dropThrowawayUser(reader)
  })

  it('pushes a due digest once when two runs overlap', async () => {
    pushOn = true
    pushes.length = 0
    await Promise.all([run(), run()])
    expect(pushes.filter((push) => push.userFk === reader.userId)).toHaveLength(1)
  })

  it('counts each event once when a truncated scan defers the events sharing its last timestamp', async () => {
    pushOn = true
    digestLimit = 3
    digestCounts.length = 0
    const [{ id: routeId }] = await sql<{ id: number }[]>`
      select id from public.routes where name = '__task_notifications_route__' and region_fk = ${regionId}`
    await sql`update public.user_settings set pushed_up_to_event_at = now() - interval '1 hour' where user_fk = ${reader.userId}`
    await sql`
      insert into public.events (region_fk, actor_fk, verb, route_fk, created_at)
      values (${regionId}, ${actor.userId}, 'update', ${routeId}, now() - interval '29 minutes')`
    // One statement, so the three share one timestamp exactly.
    await sql`
      insert into public.events (region_fk, actor_fk, verb, route_fk, created_at)
      select ${regionId}, ${actor.userId}, 'update', ${routeId}, now() - interval '28 minutes' from generate_series(1, 3)`
    const sent: number[] = []
    try {
      for (let i = 0; i < 2; i++) sent.push(((await (await run()).json()) as { digests: number }).digests)
    } finally {
      digestLimit = 500
    }
    expect(sent).toEqual([1, 1])
    // Five events: the first run stops short of the three it cannot finish, the second takes them.
    expect(digestCounts).toEqual([2, 3])
  })

  describe('which events a digest counts', () => {
    let routeId = 0
    let otherRegionId = 0
    let otherAreaId = 0

    beforeAll(async () => {
      if (!reachable) return
      ;[{ id: routeId }] = await sql<{ id: number }[]>`
        select id from public.routes where name = '__task_notifications_route__' and region_fk = ${regionId}`
      ;[{ id: otherRegionId }] = await sql<{ id: number }[]>`
        insert into public.regions (name, created_by) values ('__task_notifications_other__', ${actor.userId}) returning id`
      ;[{ id: otherAreaId }] = await sql<{ id: number }[]>`
        insert into public.areas (name, type, region_fk, created_by)
        values ('__task_notifications_other_area__', 'sector', ${otherRegionId}, ${actor.userId}) returning id`
    })

    afterAll(async () => {
      if (!reachable) return
      await sql`delete from public.events where region_fk = ${otherRegionId}`
      await sql`delete from public.areas where region_fk = ${otherRegionId}`
      await sql`delete from public.regions where id = ${otherRegionId}`
    })

    /** One run over a clean slate, `minutesAgo` per row; the ids of the reader's digest, or none. */
    const digestOf = async (
      rows: { actorFk: null | number; batch?: string; batchSize?: number; minutesAgo: number; other?: boolean }[],
    ) => {
      await sql`delete from public.events where region_fk in (${regionId}, ${otherRegionId})`
      await sql`update public.user_settings set pushed_up_to_event_at = now() - interval '1 hour' where user_fk = ${reader.userId}`
      const ids: number[] = []
      for (const row of rows) {
        const [{ id }] = await sql<{ id: number }[]>`
          insert into public.events (region_fk, actor_fk, verb, route_fk, area_fk, batch, batch_size, created_at)
          values (${row.other ? otherRegionId : regionId}, ${row.actorFk}, 'update',
            ${row.other ? null : routeId}, ${row.other ? otherAreaId : null}, ${row.batch ?? null},
            ${row.batchSize ?? null}, now() - make_interval(secs => ${row.minutesAgo * 60}))
          returning id`
        ids.push(id)
      }
      pushOn = true
      digestIds.length = 0
      await run()
      return { ids, seen: digestIds.flat().filter((id) => ids.includes(id)) }
    }

    it("leaves out the reader's own edits", async () => {
      const { ids, seen } = await digestOf([
        { actorFk: actor.userId, minutesAgo: 30 },
        { actorFk: reader.userId, minutesAgo: 29 },
      ])
      expect(seen).toEqual([ids[0]])
    })

    it('still counts an edit whose author deleted their account', async () => {
      const { ids, seen } = await digestOf([{ actorFk: null, minutesAgo: 30 }])
      expect(seen).toEqual(ids)
    })

    it('leaves out a region the reader is not a member of', async () => {
      const { ids, seen } = await digestOf([
        { actorFk: actor.userId, minutesAgo: 30 },
        { actorFk: actor.userId, minutesAgo: 29, other: true },
      ])
      expect(seen).toEqual([ids[0]])
    })

    it('reads an import batch as its newest event alone', async () => {
      const { ids, seen } = await digestOf([
        { actorFk: actor.userId, batch: 'task-notifications-batch', minutesAgo: 32 },
        { actorFk: actor.userId, batch: 'task-notifications-batch', minutesAgo: 31 },
        { actorFk: actor.userId, batch: 'task-notifications-batch', batchSize: 3, minutesAgo: 30 },
      ])
      expect(seen).toEqual([ids[2]])
    })

    it('holds back an edit from the last half minute, whose transaction may not have committed', async () => {
      const { ids, seen } = await digestOf([
        { actorFk: actor.userId, minutesAgo: 30 },
        { actorFk: actor.userId, minutesAgo: 0.1 },
      ])
      expect(seen).toEqual([ids[0]])
    })
  })
})

describe.skipIf(!reachable)('POST /api/tasks/notifications, per transport', () => {
  /** One person with a browser, one with the app, one with neither. */
  let web: SeedUser
  let app: SeedUser
  let neither: SeedUser
  let eventId = 0
  const people = () => [web, app, neither]

  beforeAll(async () => {
    if (!reachable) return
    web = await createThrowawayUser('task_notifications_web')
    app = await createThrowawayUser('task_notifications_app')
    neither = await createThrowawayUser('task_notifications_neither')
    for (const user of people()) {
      await sql`
        insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
        values (${regionId}, ${user.userId}, ${user.authId}, 'region_user', true)`
      await sql`insert into public.user_settings (auth_user_fk, user_fk) values (${user.authId}, ${user.userId})`
    }
    await sql`
      insert into public.push_subscriptions (auth_user_fk, user_fk, endpoint, p256dh, auth)
      values (${web.authId}, ${web.userId}, 'https://push.example.test/per-transport', 'key', 'secret')`
    await storeDevice(app, { platform: 'android', token: 'fcm-per-transport', transport: 'fcm' })
    const [area] = await sql<{ id: number }[]>`
      insert into public.areas (name, type, region_fk, created_by)
      values ('__task_notifications_transport_area__', 'sector', ${regionId}, ${actor.userId}) returning id`
    // Past the quiet period, so a digest is due on the first run.
    ;[{ id: eventId }] = await sql<{ id: number }[]>`
      insert into public.events (region_fk, actor_fk, verb, area_fk, created_at)
      values (${regionId}, ${actor.userId}, 'create', ${area.id}, now() - interval '30 minutes') returning id`
  })

  afterAll(async () => {
    if (!reachable) return
    await sql`delete from public.notifications where region_fk = ${regionId}`
    await sql`delete from public.events where region_fk = ${regionId}`
    await sql`delete from public.areas where region_fk = ${regionId}`
    for (const user of people()) {
      await sql`delete from public.push_subscriptions where user_fk = ${user.userId}`
      await sql`delete from public.device_push_tokens where user_fk = ${user.userId}`
      await sql`delete from auth.sessions where user_id = ${user.authId}`
      await sql`delete from public.user_settings where user_fk = ${user.userId}`
      await sql`delete from public.region_members where user_fk = ${user.userId}`
      await dropThrowawayUser(user)
    }
  })

  /** One run with a comment waiting for each person and the digest due again. */
  const runWith = async (transports: { app: boolean; web: boolean }) => {
    await sql`delete from public.notifications where region_fk = ${regionId}`
    for (const user of people()) {
      await sql`
        insert into public.notifications (actor_fk, auth_user_fk, region_fk, source_type, user_fk, event_fk, created_at)
        values (${actor.userId}, ${user.authId}, ${regionId}, 'comment', ${user.userId}, ${eventId},
          now() - interval '10 minutes')`
      await sql`
        update public.user_settings set pushed_up_to_event_at = now() - interval '1 hour', notify_comments = true
        where user_fk = ${user.userId}`
    }
    pushes.length = 0
    pushOn = transports.web
    appOn = transports.app
    try {
      return (await (await run()).json()) as { configured: boolean; digests: number; directed: number }
    } finally {
      pushOn = false
      appOn = false
    }
  }

  const sentTo = (user: SeedUser) =>
    pushes.filter((push) => push.userFk === user.userId).map((push) => push.payload.channel)
  const stamped = async (user: SeedUser) =>
    (await sql`select 1 from public.notifications where user_fk = ${user.userId} and pushed_at is not null`).length > 0
  const caughtUp = async (user: SeedUser) =>
    (
      await sql`select 1 from public.user_settings
        where user_fk = ${user.userId} and pushed_up_to_event_at > now() - interval '45 minutes'`
    ).length > 0

  it('with VAPID alone, leaves an app-only person waiting', async () => {
    const ended = await storeEndedDevice(neither, { platform: 'android', token: 'fcm-ended', transport: 'fcm' })
    const body = await runWith({ app: false, web: true })

    // An installation whose session ended is deleted by the run, and holds nothing back for its owner.
    expect(await storedDevice(ended.id)).toEqual([])

    expect(body).toMatchObject({ configured: true, digests: 1, directed: 2 })
    expect(sentTo(web).sort()).toEqual(['comments', 'digest'])
    expect(sentTo(app)).toEqual([])
    expect([await stamped(web), await caughtUp(web)]).toEqual([true, true])
    expect([await stamped(app), await caughtUp(app)]).toEqual([false, false])
    // Nothing would ever reach them, so no backlog is kept for the day they subscribe.
    expect(await stamped(neither)).toBe(true)
  })

  it('with the app transports alone, sends an app-only person their comment and one digest', async () => {
    const body = await runWith({ app: true, web: false })

    expect(body).toMatchObject({ configured: true, digests: 1, directed: 2 })
    expect(sentTo(app).sort()).toEqual(['comments', 'digest'])
    expect(sentTo(web)).toEqual([])
    expect([await stamped(app), await caughtUp(app)]).toEqual([true, true])
    expect([await stamped(web), await caughtUp(web)]).toEqual([false, false])

    // The watermark moved, so the next run has nothing left to say.
    pushes.length = 0
    appOn = true
    try {
      await run()
    } finally {
      appOn = false
    }
    expect(sentTo(app)).toEqual([])
  })

  it('with no transport, pushes nothing and stamps nothing', async () => {
    const body = await runWith({ app: false, web: false })

    expect(body).toMatchObject({ configured: false, digests: 0, directed: 0 })
    expect(pushes).toEqual([])
    expect([await stamped(web), await stamped(app), await stamped(neither)]).toEqual([false, false, false])
    expect([await caughtUp(web), await caughtUp(app)]).toEqual([false, false])
  })

  it('sends a switched-off group to neither a browser nor the app', async () => {
    await runWith({ app: false, web: false })
    await sql`update public.user_settings set notify_comments = false where user_fk in (${web.userId}, ${app.userId})`
    pushes.length = 0
    pushOn = true
    appOn = true
    try {
      await run()
    } finally {
      pushOn = false
      appOn = false
    }

    expect(sentTo(web)).toEqual(['digest'])
    expect(sentTo(app)).toEqual(['digest'])
    expect([await stamped(web), await stamped(app)]).toEqual([true, true])
  })
})
