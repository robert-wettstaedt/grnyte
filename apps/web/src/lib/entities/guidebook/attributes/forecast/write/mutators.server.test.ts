/** `forecast.refresh` through the write route: what it asks CondiCaster, and what a member can then read. */
import {
  createThrowawayUser,
  dropGuidebookRegion,
  dropThrowawayUser,
  reachable,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { writeClient } from '$lib/infra/remote/harness/testHarness'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { inspect } from 'node:util'
import type { TransactionSql } from 'postgres'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted((): Record<string, string | undefined> => ({}))
vi.mock('$env/dynamic/private', async (actual) => ({
  env: Object.assign(env, (await actual<{ env: Record<string, string> }>()).env),
}))

/** Far ahead, so no clean-up run ever counts these days as past. */
const NOW = new Date('2126-12-21T09:30:00Z')
const CRAG = { crag_id: 7, crag_name: 'Testing Slab', timezone: 'Europe/Zurich' }

/** CondiCaster, as the stub plays it. */
const service = {
  crag: CRAG as null | { crag_id: number; crag_name: string; timezone: null | string },
  /** What happens while a request is on its way. */
  meanwhile: async (): Promise<unknown> => undefined,
  retryAfter: '',
  score: 3.4,
  status: 200,
}
const PLAYING = { ...service }
const asked: string[] = []

async function answer(input: Request | string | URL) {
  const { pathname, searchParams: query } = new URL(String(input))
  const lookup = pathname.endsWith('/crags')
  asked.push(
    lookup ? `lookup ${query.get('lat')},${query.get('lon')}` : `${query.get('resolution')} ${query.get('date')}`,
  )
  await service.meanwhile()
  if (service.status !== 200) {
    return Response.json({}, { headers: { 'retry-after': service.retryAfter }, status: service.status })
  }
  if (lookup) return Response.json({ data: service.crag == null ? [] : [service.crag] })
  return Response.json({
    data: [
      query.get('resolution') === 'hourly'
        ? { condiscore: service.score, valid_at: `${query.get('date')}T09:00:00Z` }
        : { daytime_condiscore: service.score },
    ],
  })
}

let owner: SeedUser
let member: SeedUser
let stranger: SeedUser
const regionIds: number[] = []

type Point = { lat: number; long: number }

async function newArea(region: number, parent: null | number = null): Promise<number> {
  const [{ id }] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, parent_fk, region_fk, created_by)
    values ('Gebiet', 'area', ${parent}, ${region}, ${member.userId}) returning id`
  return id
}

async function newBlock(region: number, area: number, at?: Point, estimated = false): Promise<number> {
  const [{ id }] = await sql<{ id: number }[]>`
    insert into public.blocks (name, area_fk, region_fk, created_by, "order")
    values ('Block', ${area}, ${region}, ${member.userId}, 0) returning id`
  if (at != null) {
    await sql`
      with pin as (
        insert into public.geolocations (region_fk, block_fk, lat, long, estimated)
        values (${region}, ${id}, ${at.lat}, ${at.long}, ${estimated}) returning id
      )
      update public.blocks set geolocation_fk = pin.id from pin where blocks.id = ${id}`
  }
  return id
}

async function newRegion({ forecast = true, ownerId = owner.userId as null | number } = {}): Promise<number> {
  const [{ id }] = await sql<{ id: number }[]>`
    insert into public.regions (name, created_by, settings)
    values (${`__forecast_${crypto.randomUUID()}__`}, ${ownerId}, ${sql.json({ forecast })}) returning id`
  await sql`
    insert into public.region_members (region_fk, user_fk, auth_user_fk, role, is_active)
    values (${id}, ${member.userId}, ${member.authId}, 'region_user', true)`
  regionIds.push(id)
  return id
}

const newParking = (region: number, area: number, at: Point) => sql`
  insert into public.geolocations (region_fk, area_fk, lat, long) values (${region}, ${area}, ${at.lat}, ${at.long})`

async function newRoute(region: number, block: number): Promise<number> {
  const [{ id }] = await sql<{ id: number }[]>`
    insert into public.routes (name, block_fk, region_fk, created_by)
    values ('Weg', ${block}, ${region}, ${member.userId}) returning id`
  return id
}

const PIN = { lat: 46.5712, long: 9.4478 }
/** Its cell's centre is 47.05, 10.05; the middle between it and {@link PIN} lies in the cell of 46.85, 9.75. */
const FAR = { lat: 47.09, long: 10.07 }

/** A region with one area and one located block. */
async function world(options?: Parameters<typeof newRegion>[0]) {
  const region = await newRegion(options)
  const area = await newArea(region)
  return { area, block: await newBlock(region, area, PIN), region }
}

/** What a region has already asked for today, counted for whoever owns it. */
const spent = (region: number, requests: number) => sql`
  insert into public.forecast_usage (region_fk, owner_fk, day, requests)
  select id, created_by, '2126-12-21', ${requests} from public.regions where id = ${region}`

const refresh = (kind: 'area' | 'block' | 'route', id: number, detail = false, user = member) =>
  writeClient(user.authId).push('forecast.refresh', { detail, id, kind })

/** What `member` reads. */
const asMember = <T>(read: (tx: TransactionSql) => Promise<T[]>) =>
  sql.begin(async (tx) => {
    const claims = JSON.stringify({ email: member.email, role: 'authenticated', sub: member.authId })
    await tx`select set_config('request.jwt.claims', ${claims}, true)`
    await tx.unsafe('set local role app_writer')
    return [...(await read(tx))]
  })

const records = (region: number) =>
  asMember(
    (tx) => tx<{ crag: string; data: unknown; date: string; fetched: Date | null; resolution: string }[]>`
      select crag_name as crag, data, date::text, fetched_at as fetched, resolution from public.forecast_records
      where region_fk = ${region} order by resolution, date`,
  )

/** The region's matches: the area or block, and its CondiCaster crag. */
const matches = async (region: number) =>
  Object.fromEntries(
    (
      await asMember(
        (tx) => tx<{ crag: null | number; place: number }[]>`
          select crag_id as crag, coalesce(area_fk, block_fk) as place from public.forecast_links
          where region_fk = ${region}`,
      )
    ).map(({ crag, place }) => [place, crag]),
  )

/** Refreshes the block while another transaction makes a change, which commits once the refresh waits for it. */
async function refreshBehind(block: number, change: (tx: TransactionSql) => Promise<unknown>) {
  let refreshed: Promise<unknown> = Promise.resolve()
  await sql.begin(async (tx) => {
    await change(tx)
    const [{ pid }] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
    refreshed = refresh('block', block)
    await vi.waitFor(async () => {
      const waiting = await sql`select 1 from pg_stat_activity where ${pid} = any(pg_blocking_pids(pid))`
      expect(waiting).toHaveLength(1)
    }, 5000)
  })
  await refreshed
}

const lookedUp = () => asked.filter((request) => request.startsWith('lookup'))
const hoursLater = (hours: number) => vi.setSystemTime(NOW.getTime() + (hours * DAY_MS) / 24)
const daysLater = (days: number) => vi.setSystemTime(NOW.getTime() + days * DAY_MS)

beforeAll(async () => {
  if (!reachable) return
  ;[owner, member, stranger] = await Promise.all(
    ['forecast_owner', 'forecast_member', 'forecast_stranger'].map(createThrowawayUser),
  )
})

beforeEach(() => {
  env.CONDICASTER_API_KEY = 'test-key'
  env.CONDICASTER_FIXTURES = ''
  Object.assign(service, PLAYING)
  asked.length = 0
  vi.stubGlobal('fetch', vi.fn(answer))
  vi.spyOn(console, 'error')
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
})

/** What a refresh reported as a failure since the last call. */
function failures(): string[] {
  const calls = vi.mocked(console.error).mock.calls.splice(0)
  return calls.filter(([label]) => String(label).startsWith('[forecast] refresh')).map((call) => inspect(call))
}

afterEach(async () => {
  if (!reachable) return
  const reported = failures()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  for (const region of regionIds.splice(0)) {
    await sql`delete from public.forecast_usage where region_fk = ${region}`
    await dropGuidebookRegion(region)
  }
  await sql`delete from public.forecast_usage where owner_fk in (${owner.userId}, ${stranger.userId})`
  // A spent budget, a claim someone else holds and a refused request are no failures.
  expect(reported).toEqual([])
})

afterAll(async () => {
  if (!reachable) return
  await Promise.all([owner, member, stranger].map(dropThrowawayUser))
})

describe.skipIf(!reachable)('forecast.refresh', () => {
  it("stores today's hours for a located block, asking only for the centre of its cell", async () => {
    const { block, region } = await world()

    expect(await refresh('block', block)).toEqual({})

    expect(asked).toEqual(['lookup 46.55,9.45', 'hourly 2126-12-21'])
    expect(await records(region)).toEqual([
      {
        crag: 'Testing Slab',
        data: [expect.objectContaining({ at: '2126-12-21T09:00:00.000Z', score: 3.4 })],
        date: '2126-12-21',
        fetched: NOW,
        resolution: 'hourly',
      },
    ])
  })

  describe('looks up the cell of', () => {
    it("a route's block", async () => {
      const { block, region } = await world()
      await refresh('route', await newRoute(region, block))
      expect(lookedUp()).toEqual(['lookup 46.55,9.45'])
    })

    it('a block whose location is estimated', async () => {
      const { area, region } = await world()
      await refresh('block', await newBlock(region, area, FAR, true))
      expect(lookedUp()).toEqual(['lookup 47.05,10.05'])
    })

    it("a block's area when the block has no location", async () => {
      const { area, region } = await world()
      await refresh('block', await newBlock(region, area))
      expect(lookedUp()).toEqual(['lookup 46.55,9.45'])
      expect(await matches(region)).toEqual({ [area]: 7 })
    })

    it('the middle of all located blocks beneath an area, at any depth', async () => {
      const { area, region } = await world()
      await newBlock(region, await newArea(region, await newArea(region, area)), FAR)
      await newBlock(region, area)
      await newParking(region, area, { lat: 10, long: 10 })
      await refresh('area', area)
      expect(lookedUp()).toEqual(['lookup 46.85,9.75'])
    })

    it('the live blocks only', async () => {
      const { area, block, region } = await world()
      const deleted = await newBlock(region, area, FAR)
      const merged = await newBlock(region, area, FAR)
      const sector = await newArea(region, area)
      await newBlock(region, sector, FAR)
      await sql`update public.blocks set deleted_at = now() where id = ${deleted}`
      await sql`update public.blocks set deleted_at = now(), merged_into = ${block} where id = ${merged}`
      await sql`update public.areas set deleted_at = now() where id = ${sector}`
      await refresh('area', area)
      expect(lookedUp()).toEqual(['lookup 46.55,9.45'])
    })

    it('the middle of the parking when no block is located', async () => {
      const region = await newRegion()
      const area = await newArea(region)
      await newParking(region, area, PIN)
      await newParking(region, area, FAR)
      await refresh('area', area)
      expect(lookedUp()).toEqual(['lookup 46.85,9.75'])
    })

    it('nothing when there is neither', async () => {
      const region = await newRegion()
      await refresh('area', await newArea(region))
      expect(asked).toEqual([])
    })
  })

  describe('budget', () => {
    const spentRegion = async () => {
      const { region } = await world()
      await spent(region, 20)
      return region
    }

    it('sends the twentieth request of a day and not the next one', async () => {
      const { area, block, region } = await world()
      await spent(region, 18)
      await refresh('block', block)
      expect(asked).toHaveLength(2)

      await refresh('block', await newBlock(region, area, FAR))
      expect(asked).toHaveLength(2)
    })

    it('starts again with the next UTC day', async () => {
      const { block, region } = await world()
      await spent(region, 20)
      await refresh('block', block)
      expect(asked).toEqual([])

      vi.setSystemTime('2126-12-22T00:00:01Z')
      await refresh('block', block)
      expect(asked).toHaveLength(2)
    })

    it('counts two requests started together as two', async () => {
      const { area, block, region } = await world()
      const other = await newBlock(region, area, FAR)
      await spent(region, 18)
      await Promise.all([refresh('block', block), refresh('block', other)])
      expect(asked).toHaveLength(2)
    })

    it('is its own in each region, also for one owner', async () => {
      await spentRegion()
      const { block } = await world()
      await refresh('block', block)
      expect(asked).toHaveLength(2)
    })

    it('still sends in the fourth of five regions when three are spent', async () => {
      await Promise.all([spentRegion(), spentRegion(), spentRegion(), newRegion()])
      const { block } = await world()
      await refresh('block', block)
      expect(asked).toHaveLength(2)
    })

    it('is not renewed by deleting a spent region and founding another', async () => {
      const [gone] = await Promise.all([spentRegion(), spentRegion(), spentRegion()])
      await dropGuidebookRegion(gone)
      const { block } = await world()
      await refresh('block', block)
      expect(asked).toEqual([])
    })

    it('is not renewed by handing a spent region over and founding another', async () => {
      const [handed] = await Promise.all([spentRegion(), spentRegion(), spentRegion()])
      await sql`update public.regions set created_by = ${stranger.userId} where id = ${handed}`
      const { block } = await world()
      await refresh('block', block)
      expect(asked).toEqual([])
    })

    it("holds the owner's sum when requests leave together", async () => {
      const [first, second, gone] = [await newRegion(), await newRegion(), await newRegion()]
      await Promise.all([spent(first, 20), spent(second, 20), spent(gone, 18)])
      await dropGuidebookRegion(gone)
      const { block } = await world()
      await refresh('block', block, true)
      expect(asked).toHaveLength(2)
    })

    it('leaves a region that was handed over what it had left', async () => {
      const { block, region } = await world()
      await spent(region, 19)
      await sql`update public.regions set created_by = ${stranger.userId} where id = ${region}`
      await refresh('block', block)
      expect(asked).toHaveLength(1)
    })

    it('sends for a region without an owner', async () => {
      const { block } = await world({ ownerId: null })
      await refresh('block', block)
      expect(asked).toHaveLength(2)
    })
  })

  describe('match', () => {
    const moveBlock = (block: number, to: Point) =>
      sql`update public.geolocations set lat = ${to.lat}, long = ${to.long} where block_fk = ${block}`

    it('is looked up once for two places of a region in one cell', async () => {
      const { area, block, region } = await world()
      await refresh('block', block)
      await refresh('area', area)
      expect(lookedUp()).toHaveLength(1)
      expect(await matches(region)).toEqual({ [area]: 7, [block]: 7 })
    })

    it('is looked up once for two places opened together, and both get it', async () => {
      const { area, block, region } = await world()
      service.meanwhile = () => new Promise((resolve) => setTimeout(resolve, 300))
      await Promise.all([refresh('block', block), refresh('area', area)])
      expect(lookedUp()).toHaveLength(1)
      expect(await matches(region)).toEqual({ [area]: 7, [block]: 7 })
    })

    it("goes with a block's location even when the region may send nothing", async () => {
      const { area, block, region } = await world()
      await refresh('block', block)
      await sql`update public.blocks set geolocation_fk = null where id = ${block}`
      await newBlock(region, area, FAR)
      await sql`update public.forecast_usage set requests = 20 where region_fk = ${region}`
      await refresh('block', block)
      expect(await matches(region)).toEqual({})
    })

    it("goes with a block's location, which leaves its area's", async () => {
      const { area, block, region } = await world()
      await refresh('block', block)
      await sql`update public.blocks set geolocation_fk = null where id = ${block}`
      await newBlock(region, area, FAR)
      await refresh('block', block)
      expect(await matches(region)).toEqual({ [area]: 7 })
    })

    it('is looked up again by another region over the same cell', async () => {
      await refresh('block', (await world()).block)
      await refresh('block', (await world()).block)
      expect(lookedUp()).toHaveLength(2)
    })

    it('remembers for 30 days that no crag is near', async () => {
      service.crag = null
      const { area, block, region } = await world()
      await refresh('block', block)
      expect(await matches(region)).toEqual({ [block]: null })

      daysLater(29)
      await refresh('block', block)
      await refresh('area', area)
      expect(asked).toHaveLength(1)

      daysLater(31)
      service.crag = CRAG
      await refresh('block', block)
      expect(await matches(region)).toEqual({ [area]: null, [block]: 7 })
    })

    it('is stored as none for an area without a point', async () => {
      const region = await newRegion()
      const area = await newArea(region)
      await refresh('area', area)
      expect(asked).toEqual([])
      expect(await matches(region)).toEqual({ [area]: null })

      await newBlock(region, area, PIN)
      daysLater(29)
      await refresh('area', area)
      expect(asked).toEqual([])
      daysLater(31)
      await refresh('area', area)
      expect(await matches(region)).toEqual({ [area]: 7 })
    })

    it('stays with a moved block for 30 days', async () => {
      const { block } = await world()
      await refresh('block', block)
      await moveBlock(block, FAR)

      daysLater(29)
      await refresh('block', block)
      expect(lookedUp()).toEqual(['lookup 46.55,9.45'])

      daysLater(31)
      await refresh('block', block)
      expect(lookedUp()).toEqual(['lookup 46.55,9.45', 'lookup 47.05,10.05'])
    })

    it('is not taken from a cell whose own 30 days are over', async () => {
      const { area, block, region } = await world()
      await refresh('block', block)

      daysLater(31)
      service.crag = { ...CRAG, crag_id: 9 }
      await refresh('area', area)
      expect(await matches(region)).toEqual({ [area]: 9, [block]: 7 })
    })

    it('is derived again when its crag is no longer known to the region', async () => {
      const { area, block, region } = await world()
      await refresh('block', block)
      daysLater(20)
      await refresh('area', area)
      daysLater(31)
      service.crag = { ...CRAG, crag_id: 9 }
      await refresh('block', block)

      // The area's own 30 days run until day 50.
      await refresh('area', area)
      expect(await matches(region)).toEqual({ [area]: 9, [block]: 9 })
    })

    it('is not stored when the budget is spent', async () => {
      const { block, region } = await world()
      await spent(region, 20)
      await refresh('block', block)
      expect(await matches(region)).toEqual({})
    })

    it('is not stored when the lookup fails, and is asked for again after a minute', async () => {
      const { block, region } = await world()
      service.status = 503
      await refresh('block', block)
      vi.setSystemTime(NOW.getTime() + 10_000)
      await refresh('block', block)
      expect(asked).toHaveLength(1)
      expect(await matches(region)).toEqual({})

      service.status = 200
      vi.setSystemTime(NOW.getTime() + 61_000)
      await refresh('block', block)
      expect(await matches(region)).toEqual({ [block]: 7 })
    })
  })

  describe('record', () => {
    /** The scores and fetch times a member reads, by record. */
    const stored = async (region: number) =>
      Object.fromEntries(
        (await records(region)).map(({ data, date, fetched, resolution }) => [
          `${resolution} ${date}`,
          { fetched, score: Array.isArray(data) ? data[0].score : (data as null | { score: number })?.score },
        ]),
      )

    it('comes with the day cards of three days when asked for detail', async () => {
      const { block, region } = await world()
      await refresh('block', block, true)
      const days = ['daily 2126-12-21', 'daily 2126-12-22', 'daily 2126-12-23']
      expect(asked.slice(1).sort()).toEqual([...days, 'hourly 2126-12-21'])
      expect(Object.keys(await stored(region))).toEqual([...days, 'hourly 2126-12-21'])
    })

    it('covers three days also when the clocks go back', async () => {
      vi.setSystemTime('2126-10-26T22:30:00Z')
      await refresh('block', (await world()).block, true)
      expect(asked.filter((request) => request.startsWith('daily')).sort()).toEqual([
        'daily 2126-10-27',
        'daily 2126-10-28',
        'daily 2126-10-29',
      ])
    })

    it.each([
      ["the crag's day where that is ahead of UTC", 'Pacific/Kiritimati', '2126-12-22'],
      ["the crag's day where that is behind UTC", 'Pacific/Pago_Pago', '2126-12-20'],
      ['the UTC day when the crag names no timezone', null, '2126-12-21'],
    ])('is for %s', async (_, timezone, day) => {
      service.crag = { ...CRAG, timezone }
      vi.setSystemTime('2126-12-21T10:30:00Z')
      await refresh('block', (await world()).block)
      expect(asked[1]).toBe(`hourly ${day}`)
    })

    it("is for the crag's day also when the match was stored earlier", async () => {
      service.crag = { ...CRAG, timezone: 'Pacific/Kiritimati' }
      const { area, block } = await world()
      await refresh('block', block)
      vi.setSystemTime('2126-12-22T11:00:00Z')
      await refresh('block', block)
      vi.setSystemTime('2126-12-23T11:00:00Z')
      await refresh('area', area)
      expect(asked.slice(1)).toEqual(['hourly 2126-12-21', 'hourly 2126-12-23', 'hourly 2126-12-24'])
    })

    it('is reused for six hours by every place of the region', async () => {
      const { area, block, region } = await world()
      await refresh('block', block)
      hoursLater(5.9)
      await refresh('block', block)
      await refresh('area', area)
      expect(asked).toHaveLength(2)

      hoursLater(6.1)
      service.score = 1.2
      await refresh('block', block)
      expect(asked).toHaveLength(3)
      expect(await stored(region)).toEqual({ 'hourly 2126-12-21': { fetched: new Date(), score: 1.2 } })
    })

    it('is reused for 24 hours as a day card', async () => {
      const { block } = await world()
      await refresh('block', block, true)
      const dayCard = () => asked.filter((request) => request === 'daily 2126-12-22')
      hoursLater(23.9)
      await refresh('block', block, true)
      expect(dayCard()).toHaveLength(1)
      hoursLater(24.1)
      await refresh('block', block, true)
      expect(dayCard()).toHaveLength(2)
    })

    it('is fetched once by two refreshes started together', async () => {
      const { area, block } = await world()
      await refresh('block', block)
      await refresh('area', area)
      hoursLater(7)
      await Promise.all([refresh('block', block), refresh('area', area)])
      expect(asked).toHaveLength(3)
    })

    it('is fetched again by another region, which then has its own fetch time', async () => {
      const [first, second] = [await world(), await world()]
      await refresh('block', first.block)
      hoursLater(1)
      await refresh('block', second.block)
      expect(asked).toHaveLength(4)
      expect((await stored(first.region))['hourly 2126-12-21'].fetched).toEqual(NOW)
      expect((await stored(second.region))['hourly 2126-12-21'].fetched).toEqual(new Date())
    })

    it.each([429, 503])('stays as it was when CondiCaster answers %i', async (status) => {
      const { block, region } = await world()
      await refresh('block', block)
      const before = await stored(region)
      hoursLater(9)
      service.status = status
      await refresh('block', block)
      expect(asked).toHaveLength(3)
      expect(await stored(region)).toEqual(before)
    })

    it('is asked for again by no page of the region before the time a 429 named', async () => {
      const { area, block, region } = await world()
      Object.assign(service, { retryAfter: '7200', status: 429 })
      await refresh('block', block)
      service.status = 200
      const other = await newBlock(region, area, FAR)

      hoursLater(1.9)
      await refresh('block', block)
      await refresh('block', other)
      expect(asked).toHaveLength(1)

      hoursLater(2.1)
      await refresh('block', other)
      expect(asked).toHaveLength(3)
    })

    it('is not asked for before that time when it lies past midnight', async () => {
      const { block } = await world()
      vi.setSystemTime('2126-12-21T23:30:00Z')
      Object.assign(service, { retryAfter: '3600', status: 429 })
      await refresh('block', block)
      service.status = 200
      vi.setSystemTime('2126-12-22T00:20:00Z')
      await refresh('block', block)
      expect(asked).toHaveLength(1)
      vi.setSystemTime('2126-12-22T00:31:00Z')
      await refresh('block', block)
      expect(asked).toHaveLength(3)
    })

    it('is not asked for when the 429 is stored while the request waits its turn', async () => {
      const { block, region } = await world()
      await spent(region, 1)
      await refreshBehind(
        block,
        (tx) => tx`update public.forecast_usage set retry_after = '2126-12-21T10:30:00Z' where region_fk = ${region}`,
      )
      expect(asked).toEqual([])
    })

    it('holds off the region also when the 429 answers a record', async () => {
      const { area, block, region } = await world()
      await refresh('block', block)
      hoursLater(7)
      Object.assign(service, { retryAfter: '7200', status: 429 })
      await refresh('block', block)
      service.status = 200
      await refresh('block', await newBlock(region, area, FAR))
      expect(asked).toHaveLength(3)
    })

    it('leaves no row when the budget has nothing left for it', async () => {
      const { block, region } = await world()
      await spent(region, 19)
      await refresh('block', block)
      expect(asked).toHaveLength(1)
      expect(await records(region)).toEqual([])
    })

    it('written in fixture mode counts as absent outside it', async () => {
      const { block, region } = await world()
      env.CONDICASTER_FIXTURES = '1'
      await refresh('block', block, true)
      expect(asked).toEqual([])
      hoursLater(1)
      await refresh('block', block)
      expect((await records(region))[0]).toMatchObject({ crag: 'Fixture Crag (not real)', fetched: NOW })

      env.CONDICASTER_FIXTURES = ''
      await refresh('block', block)
      expect(asked).toEqual(['lookup 46.55,9.45', 'hourly 2126-12-21'])
      expect(await records(region)).toEqual([expect.objectContaining({ crag: 'Testing Slab' })])
    })
  })

  describe('sends nothing', () => {
    it('for someone outside the region, who is refused', async () => {
      const { area, block, region } = await world()
      const route = await newRoute(region, block)
      for (const answer of [
        await refresh('area', area, false, stranger),
        await refresh('block', block, false, stranger),
        await refresh('route', route, false, stranger),
      ]) {
        expect(answer).toMatchObject({ details: { status: 404 } })
      }
      expect(asked).toEqual([])
    })

    it('for a region with the forecast off', async () => {
      const { block } = await world({ forecast: false })
      await refresh('block', block)
      expect(asked).toEqual([])
    })

    it('for a deleted block', async () => {
      const { block } = await world()
      await sql`update public.blocks set deleted_at = now() where id = ${block}`
      expect(await refresh('block', block)).toMatchObject({ details: { status: 404 } })
      expect(asked).toEqual([])
    })

    it('before the write has committed', async () => {
      const applied = async () =>
        (await sql`select 1 from public.applied_writes where auth_user_fk = ${member.authId}`).length
      const { block } = await world()
      const before = await applied()
      let during = 0
      service.meanwhile = async () => void (during = await applied())
      await refresh('block', block)
      expect(during).toBe(before + 1)
    })
  })

  describe('stops', () => {
    const switchOff = (region: number, tx: TransactionSql | typeof sql = sql) =>
      tx`update public.regions set settings = '{"forecast": false}' where id = ${region}`

    it('when the region is switched off before the first request', async () => {
      const { block, region } = await world()
      await refreshBehind(block, (tx) => switchOff(region, tx))
      expect(asked).toEqual([])
      expect(await matches(region)).toEqual({})
    })

    it('and stores nothing when the region is switched off during a request', async () => {
      const { block, region } = await world()
      service.meanwhile = () => switchOff(region)
      await refresh('block', block)
      expect(asked).toEqual(['lookup 46.55,9.45'])
      expect(await matches(region)).toEqual({})
    })

    it('and stores nothing when the place moves to another region during a request', async () => {
      const [{ area, block, region }, target] = [await world(), await newRegion()]
      service.meanwhile = async () => {
        await sql`update public.areas set region_fk = ${target} where id = ${area}`
        await sql`update public.blocks set region_fk = ${target} where id = ${block}`
        await sql`update public.geolocations set region_fk = ${target} where block_fk = ${block}`
      }
      await refresh('block', block)
      expect(asked).toEqual(['lookup 46.55,9.45'])
      expect([await matches(region), await matches(target)]).toEqual([{}, {}])
    })

    it('and stores nothing when a part of the area moves to another region during a request', async () => {
      const [{ area, block, region }, target] = [await world(), await newRegion()]
      const parent = await newArea(region)
      await sql`update public.areas set parent_fk = ${parent} where id = ${area}`
      service.meanwhile = async () => {
        await sql`update public.areas set parent_fk = null, region_fk = ${target} where id = ${area}`
        await sql`update public.blocks set region_fk = ${target} where id = ${block}`
        await sql`update public.geolocations set region_fk = ${target} where block_fk = ${block}`
        // As the operator's script does, for the region the area leaves.
        for (const table of ['forecast_cells', 'forecast_links', 'forecast_records']) {
          await sql`delete from ${sql('public.' + table)} where region_fk = ${region}`
        }
      }
      await refresh('area', parent)
      expect(asked).toEqual(['lookup 46.55,9.45'])
      expect(await matches(region)).toEqual({})
    })

    it('and stores no data when the region is switched off during the request for a record', async () => {
      const { block, region } = await world()
      service.meanwhile = async () => (asked.length === 2 ? switchOff(region) : undefined)
      await refresh('block', block)
      expect(asked).toHaveLength(2)
      expect(await records(region)).toEqual([expect.objectContaining({ data: null, fetched: null })])
    })

    it.each([
      [
        'the region is switched off',
        (id: number) => `update public.regions set settings = '{"forecast": false}' where id = ${id}`,
      ],
      // What the operator's script does to the region that a part of the area leaves.
      ['a part of the area moves away', (id: number) => `delete from public.forecast_cells where region_fk = ${id}`],
    ])('when %s between the match and the record', async (_, happens) => {
      const { block, region } = await world()
      const name = `public.after_match_${region}`
      await sql.unsafe(`
        create function ${name}() returns trigger language plpgsql as $$ begin ${happens(region)}; return null; end $$;
        create trigger after_match_${region} after insert on public.forecast_links
          for each row when (new.region_fk = ${region}) execute function ${name}()`)
      try {
        await refresh('block', block)
      } finally {
        await sql.unsafe(`drop function ${name}() cascade`)
      }
      expect(asked).toEqual(['lookup 46.55,9.45'])
      expect(await records(region)).toEqual([])
    })

    it('when something else holds the region for long', async () => {
      const { block, region } = await world()
      vi.mocked(console.error).mockImplementation(() => {})
      await sql.begin(async (tx) => {
        await tx`select 1 from public.regions where id = ${region} for update`
        expect(await refresh('block', block)).toEqual({})
      })
      expect(asked).toEqual([])
      expect(failures()).toHaveLength(1)
    })
  })

  it.each(['forecast_cells', 'forecast_records'])('reports a refused row of %s without the cell', async (table) => {
    const { block, region } = await world()
    vi.mocked(console.error).mockImplementation(() => {})
    await sql.unsafe(`
      create function public.refuse_${region}() returns trigger language plpgsql as
        $$ begin raise exception 'refused'; end $$;
      create trigger refuse_${region} before insert on public.${table}
        for each row when (new.region_fk = ${region}) execute function public.refuse_${region}()`)
    try {
      expect(await refresh('block', block)).toEqual({})
    } finally {
      await sql.unsafe(`drop function public.refuse_${region}() cascade`)
    }
    const everything = vi.mocked(console.error).mock.calls.map((call) => inspect(call, { depth: 9 }))
    expect(everything.join()).not.toContain('465:94')
    expect(failures()).toEqual([expect.stringContaining('refused')])
  })
})
