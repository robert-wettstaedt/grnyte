/** The write route, through `handleSyncMutate` and its Response; read back through the queries the screens use. */
import { env } from '$env/dynamic/private'
import { zero } from '$lib/entities/feed/event/emit/testContext'
import {
  createThrowawayUser,
  dropGuidebookRegion,
  dropThrowawayUser,
  reachable,
  seedRegion,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { getUserPermissions } from '$lib/infra/hooks/auth.server'
import { newSession, sessionToken, signAccessToken } from '$lib/infra/remote/harness/testHarness'
import { queries } from '$lib/sync/zero/query/queries'
import { ApplicationError, defineMutators, mustGetMutator } from '@rocicorp/zero'
import { isHttpError } from '@sveltejs/kit'
import { sql as drizzleSql } from 'drizzle-orm'
import { SignJWT } from 'jose'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { mutators } from '../zero/mutators'
import { serverMutators } from '../zero/mutators.server'
import { asCaller, asPrivileged, defineServerMutator } from './serverMutator.server'
import { handleSyncMutate, sweepAppliedWrites } from './syncMutate.server'

const REGION = '__sync_mutate_region__'

let areaId: number
let blockId: number
let memberToken: string
let member: SeedUser
let regionId: number
let token: string
let user: SeedUser

type Answer = { body: { data?: unknown; field?: unknown; message?: string }; status: number }

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each caller asserts the shape it wants
async function read(query: { fn: (options: any) => unknown }, args: unknown): Promise<any> {
  const ctx = { authUserId: user.authId, pageState: await getUserPermissions(user.authId) }
  return zero.run(query.fn({ args, ctx }) as never)
}

/** Sends a write; a status thrown through Kit's `error` is answered as the route would. */
async function send(
  name: string,
  args: unknown,
  {
    as = token,
    headers = {},
    id = randomUUID() as unknown,
    registry,
  }: { as?: string; headers?: Record<string, string>; id?: unknown; registry?: unknown } = {},
): Promise<Answer> {
  const request = new Request('http://localhost/api/sync/mutate', {
    body: JSON.stringify({ args, id, name }),
    headers: {
      'content-type': 'application/json',
      ...(as === '' ? {} : { authorization: `Bearer ${as}` }),
      ...headers,
    },
    method: 'POST',
  })
  try {
    const response = await handleSyncMutate(request, registry as never)
    return { body: (await response.json()) as Answer['body'], status: response.status }
  } catch (thrown) {
    if (!isHttpError(thrown)) throw thrown
    return { body: thrown.body, status: thrown.status }
  }
}

const savedAreas = async () =>
  ((await read(queries.listUserAllFavorites, { userId: user.userId })) as { areaFk: null | number }[]).map(
    (row) => row.areaFk,
  )

async function newRoute(name: string) {
  const [row] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by)
    values (${name}, ${blockId}, ${regionId}, ${user.userId}) returning id`
  return row.id
}

const routeName = async (id: number) =>
  ((await read(queries.listRoutes, { routeId: id })) as { id: number; name: string }[]).find((row) => row.id === id)
    ?.name

const edit = (id: number, from: string, name: string) => ({
  blockId: String(blockId),
  id: String(id),
  name,
  was: { name: from },
})

const createEvents = (areaFk: number) =>
  read(queries.listEvents, { regionFk: regionId, scope: { id: areaFk, type: 'area' } })

/** Two hours old, so an hour past its end. */
const expired = async () =>
  new SignJWT({ role: 'authenticated', session_id: await newSession(user.authId) })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setAudience('authenticated')
    .setSubject(user.authId)
    .setIssuedAt('2 hours ago')
    .setExpirationTime('1 hour ago')
    .sign(new TextEncoder().encode(env.SUPABASE_JWT_SECRET))

const newArea = (name: string) => ({ name, regionFk: String(regionId) })

const areasNamed = async (name: string) =>
  ((await read(queries.listAreas, {})) as { id: number; name: string; regionFk: number }[])
    .filter((row) => row.regionFk === regionId && row.name === name)
    .map((row) => row.id)

const favorite = (saved = true) => ({ entityId: areaId, entityType: 'area', saved, userId: user.userId })

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedRegion(REGION, 'region_maintainer')
  regionId = seeded.regionId
  user = seeded.user
  token = await sessionToken(user.authId)
  const [area] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__sync_mutate_area__', 'area', ${regionId}, ${user.userId}) returning id`
  areaId = area.id
  const [block] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values ('__sync_mutate_block__', ${areaId}, ${regionId}, ${user.userId}, 0) returning id`
  blockId = block.id
  // Reads the region, edits nothing.
  member = await createThrowawayUser('sync_mutate')
  memberToken = await sessionToken(member.authId)
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${regionId}, ${member.userId}, ${member.authId}, 'region_user', true)`
})

afterAll(async () => {
  if (!reachable) return
  await sql`delete from public.favorites where region_fk = ${regionId}`
  await sql`delete from public.notifications where region_fk = ${regionId}`
  await dropGuidebookRegion(regionId)
  await dropThrowawayUser(member)
})

describe.skipIf(!reachable)('a write', () => {
  it('saves a favorite the member then finds among their saved ones', async () => {
    expect((await send('favorites.set', favorite())).status).toBe(200)

    expect(await savedAreas()).toContain(areaId)
    await send('favorites.set', favorite(false))
  })

  it('answers the new area, and it can be read by that id', async () => {
    const { body, status } = await send('areas.create', newArea('Created Here'))

    expect(status).toBe(200)
    const { id } = body.data as { id: number }
    expect(await read(queries.area, { id })).toMatchObject({ name: 'Created Here' })
  })
})

describe.skipIf(!reachable)('a build below the required app version', () => {
  /** Sets the required version and moves past the minute the gate keeps its last reading. */
  async function requireVersion(version: null | string) {
    await sql`update public.app_versions set required = ${version}`
    vi.setSystemTime(Date.now() + 61_000)
  }

  let before: null | string = null

  beforeAll(async () => {
    ;[{ required: before }] = await sql<{ required: null | string }[]>`select required from public.app_versions`
    vi.useFakeTimers({ toFake: ['Date'] })
  })
  afterAll(async () => {
    await sql`update public.app_versions set required = ${before}`
    vi.useRealTimers()
  })

  it('is refused with app_update_required, while the web, which sends no version, still writes', async () => {
    await requireVersion('2.0.0')

    const old = await send('favorites.set', favorite(), { headers: { 'x-app-version': '1.9.9' } })
    expect(old.status).toBe(400)
    expect(old.body).toEqual({ error: { code: 'app_update_required', minVersion: '2.0.0' } })
    expect(await savedAreas()).not.toContain(areaId)

    expect((await send('favorites.set', favorite(), { headers: { 'x-app-version': '2.0.0' } })).status).toBe(200)
    await send('favorites.set', favorite(false))
    expect((await send('favorites.set', favorite())).status).toBe(200)
    await send('favorites.set', favorite(false))
  })

  it('writes again once the required version is lowered', async () => {
    await requireVersion('2.0.0')
    expect((await send('favorites.set', favorite(), { headers: { 'x-app-version': '1.0.0' } })).status).toBe(400)

    await requireVersion(null)
    expect((await send('favorites.set', favorite(), { headers: { 'x-app-version': '1.0.0' } })).status).toBe(200)
    await send('favorites.set', favorite(false))
  })
})

describe.skipIf(!reachable)('who may write, and what a request is', () => {
  it.each([
    ['no token', async () => ''],
    ['a forged token', async () => `${token.slice(0, -4)}AAAA`],
    ['an expired token', expired],
    [
      'a token whose session was ended',
      async () => {
        const sessionId = await newSession(user.authId)
        await sql`delete from auth.sessions where id = ${sessionId}`
        return signAccessToken(user.authId, undefined, sessionId)
      },
    ],
  ])('refuses %s and writes nothing', async (_, as) => {
    expect((await send('favorites.set', favorite(), { as: await as() })).status).toBe(401)
    expect(await savedAreas()).not.toContain(areaId)
  })

  it.each(['made.up', 'areas', 'toString'])('refuses the name %s, which is no mutator', async (name) => {
    expect((await send(name, {})).status).toBe(400)
  })

  it('refuses a body without a write id', async () => {
    expect((await send('favorites.set', favorite(), { id: null })).status).toBe(400)
    expect(await savedAreas()).not.toContain(areaId)
  })

  it('refuses a body that is not JSON', async () => {
    const request = new Request('http://localhost/api/sync/mutate', {
      body: 'nonsense',
      headers: { authorization: `Bearer ${token}` },
      method: 'POST',
    })
    expect((await handleSyncMutate(request)).status).toBe(400)
  })

  it('refuses arguments the mutator does not accept, in our words', async () => {
    const { body, status } = await send('favorites.set', { entityId: 'secret' })

    expect(status).toBe(400)
    expect(JSON.parse(body.message!)).toMatchObject({ message: 'error_server_title' })
  })

  it('refuses a member who may not edit, and changes nothing', async () => {
    const routeId = await newRoute('Kept Name')

    expect((await send('routes.update', edit(routeId, 'Kept Name', 'Taken Over'), { as: memberToken })).status).toBe(
      400,
    )
    expect(await routeName(routeId)).toBe('Kept Name')
  })
})

describe.skipIf(!reachable)('a write sent more than once', () => {
  it('applies once, and answers the same both times', async () => {
    const id = randomUUID()
    const first = await send('areas.create', newArea('Sent Twice'), { id })
    const second = await send('areas.create', newArea('Sent Twice'), { id })

    expect(first.status).toBe(200)
    expect(second).toEqual(first)
    expect(await areasNamed('Sent Twice')).toEqual([(first.body.data as { id: number }).id])
    expect(await createEvents((first.body.data as { id: number }).id)).toHaveLength(1)
  })

  it('applies once when both copies arrive at the same moment', async () => {
    const id = randomUUID()
    const answers = await Promise.all([1, 2].map(() => send('areas.create', newArea('At Once'), { id })))

    expect(answers[0].status).toBe(200)
    expect(answers[1]).toEqual(answers[0])
    expect(await areasNamed('At Once')).toEqual([(answers[0].body.data as { id: number }).id])
    expect(await createEvents((answers[0].body.data as { id: number }).id)).toHaveLength(1)
  })

  it("refuses another member's id, and shows nothing of the recorded answer", async () => {
    const id = randomUUID()
    const { body } = await send('areas.create', newArea('Mine'), { id })
    const other = await send('areas.create', newArea('Mine'), { as: memberToken, id })

    expect(other.status).toBe(409)
    expect(JSON.stringify(other.body)).not.toContain(String((body.data as { id: number }).id))
  })

  it('refuses the id for another mutator, and does not run it', async () => {
    const id = randomUUID()
    const { body } = await send('areas.create', newArea('Not Deleted'), { id })
    const areaFk = (body.data as { id: number }).id

    expect((await send('areas.delete', { id: areaFk }, { id })).status).toBe(409)
    expect(await areasNamed('Not Deleted')).toEqual([areaFk])
  })

  it('judges a refused write again', async () => {
    const id = randomUUID()
    const taken = await newRoute('Taken')
    const routeId = await newRoute('Waiting')
    expect((await send('routes.update', edit(routeId, 'Waiting', 'Taken'), { id })).status).toBe(400)
    await sql`update public.routes set name = 'Freed' where id = ${taken}`

    expect((await send('routes.update', edit(routeId, 'Waiting', 'Taken'), { id })).status).toBe(200)
    expect(await routeName(routeId)).toBe('Taken')
  })
})

describe.skipIf(!reachable)('a refusal', () => {
  it('names the field and our message', async () => {
    await newRoute('Occupied')
    const { body, status } = await send('routes.update', edit(await newRoute('Renaming'), 'Renaming', 'Occupied'))

    expect(status).toBe(400)
    expect(body.field).toBe('name')
    expect(JSON.parse(body.message!)).toMatchObject({ message: 'routes_nameExists' })
  })

  it('answers the status the refusal names', async () => {
    const { body, status } = await send('favorites.set', { ...favorite(), entityId: 2_000_000_000 })

    expect(status).toBe(404)
    expect(JSON.parse(body.message!)).toMatchObject({ message: 'areas_notFound' })
  })

  it('says nothing of a database error', async () => {
    let reached = false
    const registry = defineMutators(serverMutators, {
      probe: {
        breaks: defineServerMutator(async ({ ctx, tx }) => {
          reached = true
          await asCaller(tx, ctx, (db) => db.execute(drizzleSql`select 'secret-crag'::int`))
        }),
      },
    })
    const { body } = await send('probe.breaks', undefined, { registry })

    // A mutator without arguments: JSON drops the key, and the route has to run it all the same.
    expect(reached).toBe(true)
    expect(JSON.parse(body.message!)).toMatchObject({ message: 'error_server_title' })
    expect(JSON.stringify(body)).not.toContain('secret-crag')
  })

  it('says nothing of a refusal whose message we did not write', async () => {
    const registry = defineMutators(serverMutators, {
      probe: {
        refuses: defineServerMutator(async () => {
          throw new ApplicationError('relation "secret_crag" does not exist')
        }),
      },
    })
    const { body } = await send('probe.refuses', undefined, { registry })

    expect(JSON.parse(body.message!)).toMatchObject({ message: 'error_server_title' })
    expect(JSON.stringify(body)).not.toContain('secret_crag')
  })
})

describe.skipIf(!reachable)('deferred work', () => {
  it('runs once after a write, not after a refused one and not after a replay', async () => {
    const ran: string[] = []
    const registry = defineMutators(serverMutators, {
      probe: {
        defer: defineServerMutator(async ({ args, ctx }) => {
          ctx.afterCommit(async () => void ran.push(String(args)))
          if (args === 'refused') throw new ApplicationError('refused')
        }),
      },
    })
    const id = randomUUID()
    await send('probe.defer', 'refused', { registry })
    await send('probe.defer', 'applied', { id, registry })
    await send('probe.defer', 'applied', { id, registry })

    expect(ran).toEqual(['applied'])
  })
})

describe.skipIf(!reachable)('a recorded write', () => {
  const DAY = 24 * 60 * 60 * 1000
  /** Older than any row another suite keeps (29 days), younger than what the cleanup task deletes meanwhile (30). */
  const backdate = (id: string) =>
    sql`update public.applied_writes set created_at = now() - interval '29 days 20 hours' where id = ${id}`
  const sweep = (daysAgo: number) => sweepAppliedWrites(new Date(Date.now() - daysAgo * DAY))

  // A row left by a run that failed would be counted.
  beforeAll(async () => {
    if (reachable) await sweep(29.5)
  })

  it('is run again when it is sent again after a sweep whose cut lies after it', async () => {
    const id = randomUUID()
    const first = await send('areas.create', newArea('Swept'), { id })
    await sql`update public.areas set name = 'Renamed' where id = ${(first.body.data as { id: number }).id}`
    await backdate(id)

    expect(await sweep(29.5)).toBe(1)

    const second = await send('areas.create', newArea('Swept'), { id })
    expect(second.status).toBe(200)
    expect(await areasNamed('Swept')).toEqual([(second.body.data as { id: number }).id])
  })

  it('still answers what it answered after a sweep whose cut lies before it', async () => {
    const id = randomUUID()
    const first = await send('areas.create', newArea('Kept'), { id })
    await backdate(id)

    expect(await sweep(29.9)).toBe(0)

    expect(await send('areas.create', newArea('Kept'), { id })).toEqual(first)
    expect(await areasNamed('Kept')).toHaveLength(1)
  })
})

/** A probe's own text, in the authored shape the route lets through. */
const said = (text: string) => JSON.stringify({ message: 'error_server_title', params: { text } })
const heard = (message: string | undefined) =>
  (JSON.parse(message ?? '{}') as { params?: { text?: string } }).params?.text

describe.skipIf(!reachable)('the session check on a write', () => {
  it('answers 401 for a session revoked while its token is still valid, and writes nothing', async () => {
    const sessionId = await newSession(user.authId)
    await sql`delete from auth.sessions where id = ${sessionId}`

    const before = await savedAreas()
    const { status } = await send('favorites.set', favorite(), {
      as: await signAccessToken(user.authId, undefined, sessionId),
    })

    expect(status).toBe(401)
    expect(await savedAreas()).toEqual(before)
  })

  it('fails a failed read like a failed user load, a 5xx and never the 401 that signs out', async () => {
    // Postgres refuses a malformed uuid, so the read itself throws.
    await expect(
      send('favorites.set', favorite(), { as: await signAccessToken(user.authId, undefined, 'not-a-uuid') }),
    ).rejects.toSatisfy((thrown) => !isHttpError(thrown))
  })
})

describe.skipIf(!reachable)('the transaction a write runs in', () => {
  it('runs as app_writer with the caller claims', async () => {
    const registry = defineMutators(serverMutators, {
      probe: {
        whoami: defineServerMutator(async ({ ctx, tx }) => {
          const [row] = await asCaller(tx, ctx, (db) =>
            db.execute<{ role: string; sub: string }>(
              drizzleSql`select current_user as role, current_setting('request.jwt.claim.sub') as sub`,
            ),
          )
          throw new ApplicationError(said(`${row.role}|${row.sub}`))
        }),
      },
    })
    const { body } = await send('probe.whoami', undefined, { registry })

    expect(heard(body.message)).toBe(`app_writer|${user.authId}`)
  })

  it('refuses a field changed meanwhile, naming it, and writes nothing', async () => {
    const id = await newRoute('Loaded')
    await sql`update public.routes set name = 'Theirs' where id = ${id}`
    const { body, status } = await send('routes.update', edit(id, 'Loaded', 'Mine'))

    expect(status).toBe(400)
    expect(body.field).toBe('name')
    expect(JSON.parse(body.message!)).toMatchObject({ message: 'queued_fieldChanged' })
    expect(await routeName(id)).toBe('Theirs')
  })
})

describe.skipIf(!reachable)('privileged writes', () => {
  type Db = Parameters<Parameters<typeof asPrivileged>[1]>[0]
  let foreignRegionId: number

  beforeAll(async () => {
    const [foreign] = await sql<{ id: number }[]>`
      insert into public.regions (name, created_by) values ('__sync_mutate_foreign__', ${user.userId}) returning id`
    foreignRegionId = foreign.id
  })

  afterAll(async () => {
    await sql`delete from public.region_members where region_fk = ${foreignRegionId}`
    await sql`delete from public.regions where id = ${foreignRegionId}`
  })

  // A membership in a region the caller does not administer: RLS refuses it, the login role does not.
  const join = (wrap: 'caller' | 'privileged', thenFail = false) =>
    defineMutators(serverMutators, {
      probe: {
        join: defineServerMutator(async ({ ctx, tx }) => {
          const write = async (db: Db) => {
            await db.execute(drizzleSql`
              insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
              values (${foreignRegionId}, ${user.userId}, ${user.authId}, 'region_user', true)`)
            if (thenFail) throw new ApplicationError(said('after the write'))
          }
          await (wrap === 'caller' ? asCaller(tx, ctx, write) : asPrivileged(tx, write))
        }),
      },
    })

  async function memberships() {
    const [row] = await sql<{ count: number }[]>`
      select count(*)::int as count from public.region_members where region_fk = ${foreignRegionId}`
    return row.count
  }

  it('refuses the write as the caller', async () => {
    const { status } = await send('probe.join', undefined, { registry: join('caller') })

    expect(status).toBeGreaterThanOrEqual(400)
    expect(await memberships()).toBe(0)
  })

  it('rolls a privileged write back with its write', async () => {
    const { body } = await send('probe.join', undefined, { registry: join('privileged', true) })

    expect(heard(body.message)).toBe('after the write')
    expect(await memberships()).toBe(0)
  })

  it('commits a privileged write with its write', async () => {
    const { status } = await send('probe.join', undefined, { registry: join('privileged') })

    expect(status).toBe(200)
    expect(await memberships()).toBe(1)
  })
})

describe('server registry', () => {
  // Leaves of a registry carry `mutatorName`; namespaces are plain objects.
  const names = (node: object, out: string[] = []): string[] => {
    for (const value of Object.values(node)) {
      if (typeof value === 'function' && 'mutatorName' in value) out.push(String(value.mutatorName))
      else if (value != null && typeof value === 'object') names(value, out)
    }
    return out
  }

  it('gives every client mutator its own server def, never the client half', () => {
    const clientNames = names(mutators)
    expect(clientNames.length).toBeGreaterThan(0)

    for (const name of clientNames) {
      expect(mustGetMutator(serverMutators, name).fn).not.toBe(mustGetMutator(mutators, name).fn)
    }
  })
})
