/** `forecastFor` over the rows a device holds. */
import { fakeTables } from '$lib/sync/powersync/live/tables.fixture'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { flushSync } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ForecastRefresh } from './dto'

const app = vi.hoisted(() => ({ dev: false }))
vi.mock('$app/environment', async (original) => ({
  ...(await original<object>()),
  get dev() {
    return app.dev
  },
}))
vi.mock('$lib/sync/powersync/db/db.svelte', async (original) => ({
  ...(await original<object>()),
  ...(await import('$lib/sync/powersync/live/tables.fixture')).openDatabase(),
}))
const clock = $state({ now: 0 })
vi.mock('$lib/ui/device/now.svelte', () => ({ now: () => clock.now }))
let fake: ReturnType<typeof fakeTables>
vi.mock('$lib/sync/powersync/live/collections', () => ({ collections: () => fake.collections }))

const { forecastFor } = await import('./resources.svelte')

const NOW = '2026-12-21T09:30:00Z'
const HOUR = DAY_MS / 24
const at = (offset: number) => new Date(Date.parse(NOW) + offset).toISOString()

let rows = 0
const hour = (start: string, score: number) => ({
  at: start,
  humidity: 60,
  rain: 0,
  score,
  temperature: 4,
  wind: 8,
})
const link = (of: { area_fk: number } | { block_fk: number }, row: object = {}) => ({
  area_fk: null,
  block_fk: null,
  crag_id: 7,
  created_at: NOW,
  fixture: 0,
  id: `l-${++rows}`,
  nid: rows,
  recheck_after: at(DAY_MS),
  region_fk: 1,
  ...of,
  ...row,
})
const hourly = (
  row: object = {},
  data: unknown = [hour('2026-12-21T08:00:00Z', 2.1), hour('2026-12-21T09:00:00Z', 3.4)],
) => ({
  crag_id: 7,
  crag_name: 'Testing Slab',
  created_at: NOW,
  data: data == null ? null : JSON.stringify(data),
  date: '2026-12-21',
  fetched_at: at(-HOUR),
  fixture: 0,
  id: `f-${++rows}`,
  nid: rows,
  refresh_after: at(HOUR),
  region_fk: 1,
  resolution: 'hourly',
  timezone: 'Europe/Zurich',
  ...row,
})
const daily = (date: string, row: object = {}) =>
  hourly(
    { date, resolution: 'daily', ...row },
    { explanation: null, high: 6, low: -1, score: 3, sunrise: null, sunset: null },
  )
const WEEKEND = [daily('2026-12-21'), daily('2026-12-22'), daily('2026-12-23')]

const guidebook = {
  blocks: [
    { area_fk: 10, id: 'b-1', nid: 1 },
    { area_fk: 10, id: 'b-2', nid: 2 },
  ],
  routes: [{ block_fk: 1, id: 'r-99', nid: 99 }],
}

let cleanup = () => {}
/** What the page of `kind` and `id` reads, with these rows on the device. */
async function open(
  kind: ForecastRefresh['kind'],
  id: number,
  { links = [link({ area_fk: 10 })], records = [hourly()] }: { links?: object[]; records?: object[] } = {},
) {
  fake.seed({ ...guidebook, forecast_links: links, forecast_records: records } as Parameters<typeof fake.seed>[0])
  let forecast!: ReturnType<typeof forecastFor>
  cleanup = $effect.root(() => {
    forecast = forecastFor(
      () => kind,
      () => id,
    )
  })
  fake.ready()
  await vi.waitFor(() => {
    flushSync()
    expect(forecast.answered).toBe(true)
  })
  return forecast
}
const read = async (...page: Parameters<typeof open>) => (await open(...page)).data

beforeEach(() => {
  app.dev = false
  clock.now = Date.parse(NOW)
  fake = fakeTables()
})
afterEach(() => cleanup())

describe('forecastFor', () => {
  it("shows nothing of yesterday's hourly record", async () => {
    const forecast = await read('area', 10, {
      records: [hourly({ date: '2026-12-20', refresh_after: at(-HOUR) }, [hour('2026-12-21T09:00:00Z', 3.4)])],
    })
    expect(forecast).toMatchObject({ current: undefined, hours: [], hoursFetchedAt: undefined })
  })

  it('picks the hour that is running, with the crag and when it was fetched', async () => {
    const forecast = await read('area', 10)
    expect(forecast.current?.score).toBe(3.4)
    expect(forecast.hours).toHaveLength(2)
    expect(forecast).toMatchObject({
      crag: 'Testing Slab',
      hoursFetchedAt: Date.parse(at(-HOUR)),
      timezone: 'Europe/Zurich',
    })
  })

  it('moves on when the next hour starts, on a page left open', async () => {
    const hours = [hour('2026-12-21T09:00:00Z', 3.4), hour('2026-12-21T10:00:00Z', 4.4)]
    const forecast = await open('area', 10, { records: [hourly({}, hours)] })
    expect(forecast.data.current?.score).toBe(3.4)
    clock.now = Date.parse('2026-12-21T10:00:00Z')
    flushSync()
    expect(forecast.data.current?.score).toBe(4.4)
  })

  it.each([
    ["the crag's timezone", 'Pacific/Auckland', '2026-12-22'],
    ['UTC without one', null, '2026-12-21'],
    ['UTC for one that this device does not know', 'Mars/Olympus', '2026-12-21'],
  ])('takes today from %s', async (_, timezone, today) => {
    clock.now = Date.parse('2026-12-21T12:30:00Z')
    const noon = [hour('2026-12-21T12:00:00Z', 3.4)]
    const other = [hour('2026-12-21T12:00:00Z', 0.2)]
    const forecast = await read('area', 10, {
      records: ['2026-12-21', '2026-12-22'].map((date) => hourly({ date, timezone }, date === today ? noon : other)),
    })
    expect(forecast.current?.score).toBe(3.4)
  })

  it.each([
    ['block', 1, 8],
    ['block', 2, 7],
    ['route', 99, 8],
    ['area', 10, 7],
  ] as const)("reads a %s's own match, else its area's (%i)", async (kind, id, crag) => {
    const forecast = await read(kind, id, {
      links: [link({ area_fk: 10 }), link({ block_fk: 1 }, { crag_id: 8 })],
      records: [
        hourly({ crag_name: '7' }),
        hourly({ crag_id: 8, crag_name: '8' }),
        hourly({ crag_id: 9, crag_name: '9' }),
      ],
    })
    expect(forecast.crag).toBe(String(crag))
  })

  it("never reads another region's record of the same crag", async () => {
    expect((await read('area', 10, { records: [hourly({ region_fk: 2 })] })).current).toBeUndefined()
  })

  it('lists the days from today on, oldest first, with the older fetch time', async () => {
    const forecast = await read('area', 10, {
      records: [
        daily('2026-12-23'),
        daily('2026-12-20'),
        daily('2026-12-21', { fetched_at: at(-3 * HOUR) }),
        daily('2026-12-22', { data: null, fetched_at: null }),
      ],
    })
    expect(forecast.days.map(({ date }) => date)).toEqual(['2026-12-21', '2026-12-23'])
    expect(forecast.daysFetchedAt).toBe(Date.parse(at(-3 * HOUR)))
  })

  describe('due', () => {
    it.each<[string, { links?: object[]; records?: object[] }, { detail: boolean; summary: boolean }]>([
      ['nothing while all is fresh', { records: [hourly(), ...WEEKEND] }, { detail: false, summary: false }],
      ['only the day cards when they are missing', {}, { detail: true, summary: false }],
      [
        'the day cards when one is stale',
        { records: [hourly(), WEEKEND[0], WEEKEND[1], daily('2026-12-23', { refresh_after: at(-1) })] },
        { detail: true, summary: false },
      ],
      ['all without a match', { links: [], records: [] }, { detail: true, summary: true }],
      [
        'all when the match is to be checked again',
        { links: [link({ area_fk: 10 }, { recheck_after: at(-1) })], records: [hourly(), ...WEEKEND] },
        { detail: true, summary: true },
      ],
      [
        'nothing without a CondiCaster crag',
        { links: [link({ area_fk: 10 }, { crag_id: null })], records: [] },
        { detail: false, summary: false },
      ],
      [
        'all when the hourly record is stale',
        { records: [hourly({ refresh_after: at(-1) }), ...WEEKEND] },
        { detail: true, summary: true },
      ],
      [
        "all when the only hourly record is yesterday's",
        { records: [hourly({ date: '2026-12-20' }), ...WEEKEND] },
        { detail: true, summary: true },
      ],
      [
        'nothing while someone else is fetching',
        { records: [hourly({ data: null, fetched_at: null }), ...WEEKEND] },
        { detail: false, summary: false },
      ],
    ])('is %s', async (_, held, due) => {
      expect((await read('area', 10, held)).due).toEqual(due)
    })

    it("follows the area's match for a block without one of its own", async () => {
      expect((await read('block', 2)).due.summary).toBe(false)
    })
  })

  it('takes fixture rows as absent outside development', async () => {
    const held = { links: [link({ area_fk: 10 }, { fixture: 1 })], records: [hourly({ fixture: 1 })] }
    expect(await read('area', 10, held)).toMatchObject({ crag: undefined, current: undefined, due: { summary: true } })
    cleanup()
    app.dev = true
    fake = fakeTables()
    expect((await read('area', 10, held)).current?.score).toBe(3.4)
  })
})
