/** The line above a page's action buttons, with the pill in it, over the rows a device holds. */
import GeolocationMeta from '$lib/entities/guidebook/attributes/geolocation/model/GeolocationMeta.svelte'
import { fakeTables } from '$lib/sync/powersync/live/tables.fixture'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { cleanup, render, screen, waitFor } from '@testing-library/svelte'
import { flushSync, type ComponentProps } from 'svelte'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LocationLine from './LocationLine.svelte'

const env = $state({ confirmed: true, forecast: true, online: true })
vi.mock('$lib/ui/connectivity/online.svelte', async (original) => ({
  ...(await original<object>()),
  isOnline: () => env.online,
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ userRegions: [{ regionFk: 1, settings: { forecast: env.forecast } }] }),
}))
vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
vi.mock('$lib/sync/powersync/db/db.svelte', async (original) => ({
  ...(await original<object>()),
  ...(await import('$lib/sync/powersync/live/tables.fixture')).openDatabase(() => env.confirmed),
}))
let fake: ReturnType<typeof fakeTables>
vi.mock('$lib/sync/powersync/live/collections', () => ({ collections: () => fake.collections }))

const sent: unknown[] = []
let answer: PromiseWithResolvers<void>
vi.mock('$lib/sync/write/write', () => ({
  write: ({ args, mutator }: { args: unknown; mutator: { mutatorName: string } }) => {
    sent.push([mutator.mutatorName, args])
    return answer.promise
  },
}))
const toast = vi.hoisted(() => vi.fn())
vi.mock('$lib/ui/context/toast/toast', async (original) => ({ ...(await original<object>()), notifyError: toast }))

const at = (offset: number) => new Date(Date.now() + offset).toISOString()
const link = {
  area_fk: 10,
  block_fk: null,
  crag_id: 7,
  fixture: 0,
  id: 'l-1',
  nid: 1,
  recheck_after: at(DAY_MS),
  region_fk: 1,
}
const record = (score: null | number, row: object = {}) => ({
  crag_id: 7,
  crag_name: 'Testing Slab',
  data: JSON.stringify([{ at: at(-60_000), humidity: 60, rain: 0, score, temperature: 4, wind: 8 }]),
  date: at(0).slice(0, 10),
  fetched_at: at(-60_000),
  fixture: 0,
  id: 'f-1',
  nid: 1,
  refresh_after: at(DAY_MS / 4),
  region_fk: 1,
  resolution: 'hourly',
  timezone: 'UTC',
  ...row,
})

type Props = ComponentProps<typeof LocationLine>
/** The line on an area's page, with these rows on the device. */
async function show(rows: { forecast_links?: object[]; forecast_records?: object[] } = {}, props: Partial<Props> = {}) {
  fake.seed(rows as Parameters<typeof fake.seed>[0])
  const { container } = render(LocationLine, { id: 10, kind: 'area', regionFk: 1, ...props })
  fake.ready()
  await new Promise((resolve) => setTimeout(resolve, 20))
  flushSync()
  return container
}
const held = (score: null | number, row?: object) => ({
  forecast_links: [link],
  forecast_records: [record(score, row)],
})
const placeholder = (container: HTMLElement) => container.querySelector('.animate-pulse')

beforeEach(() => {
  Object.assign(env, { confirmed: true, forecast: true, online: true })
  sent.length = 0
  toast.mockReset()
  answer = Promise.withResolvers<void>()
  fake = fakeTables()
})

describe('the pill', () => {
  it("shows the running hour's score as a link to the page's forecast", async () => {
    await show(held(3.4))
    const pill = screen.getByRole('link', { name: 'CondiCaster score 3.4 out of 5, open the forecast' })
    expect(pill.getAttribute('href')).toBe('/areas/10/forecast')
    expect(pill.textContent?.trim()).toBe('3.4')
  })

  it.each([
    [0, 1],
    [0.9, 1],
    [1, 2],
    [2, 3],
    [2.94, 3],
    [2.96, 4],
    [3.7, 4],
    [3.8, 5],
    [4.2, 5],
    [4.3, 6],
    [4.7, 6],
    [4.8, 7],
    [5, 7],
  ])('takes the colour of the band that the shown score lies in (%f)', async (score, band) => {
    await show(held(score))
    expect(screen.getByRole('link').getAttribute('style')).toContain(`var(--forecast-${band})`)
  })

  it('shows nothing for an hour without a score', async () => {
    const container = await show(held(null))
    expect(screen.queryByRole('link')).toBeNull()
    expect(placeholder(container)).toBeNull()
  })
})

describe('the refresh', () => {
  it.each<[string, () => void, Parameters<typeof show>[0], Partial<Props>]>([
    ['offline', () => (env.online = false), {}, {}],
    ['with the forecast off', () => (env.forecast = false), {}, {}],
    ['while nothing is due', () => {}, held(3.4), {}],
    ['before the rows on the device are the latest', () => (env.confirmed = false), {}, {}],
    ['for a page made on this device and not uploaded', () => {}, {}, { id: -3 }],
  ])('is not asked for %s', async (_, given, rows, props) => {
    given()
    const container = await show(rows, props)
    expect(sent).toEqual([])
    expect(placeholder(container)).toBeNull()
  })

  it('is asked for once, for the summary', async () => {
    await show()
    answer.resolve()
    await answer.promise
    flushSync()
    expect(sent).toEqual([['forecast.refresh', { detail: false, id: 10, kind: 'area' }]])
  })

  it('is asked for again on another page in the same place', async () => {
    const { rerender } = render(LocationLine, { id: 10, kind: 'area', regionFk: 1 })
    fake.ready()
    await waitFor(() => expect(sent).toHaveLength(1))
    await rerender({ id: 11 })
    await waitFor(() => expect(sent.at(-1)).toEqual(['forecast.refresh', { detail: false, id: 11, kind: 'area' }]))
  })

  it('holds the place of the pill, which ends with it when nothing comes', async () => {
    const container = await show()
    expect(placeholder(container)).not.toBeNull()
    answer.resolve()
    await waitFor(() => expect(placeholder(container)).toBeNull())
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('gives its place to the pill when the rows arrive', async () => {
    const container = await show()
    fake.seed(held(4.4) as Parameters<typeof fake.seed>[0])
    expect((await screen.findByRole('link')).textContent?.trim()).toBe('4.4')
    expect(placeholder(container)).toBeNull()
  })

  it('leaves the pill it has in place while it runs', async () => {
    const container = await show(held(3.4, { refresh_after: at(-1) }))
    expect(sent).toHaveLength(1)
    expect(screen.getByRole('link').textContent?.trim()).toBe('3.4')
    expect(placeholder(container)).toBeNull()
  })

  it('that fails ends quietly', async () => {
    const container = await show()
    answer.reject(new Error('503'))
    await waitFor(() => expect(placeholder(container)).toBeNull())
    expect(toast).not.toHaveBeenCalled()
    expect(sent).toHaveLength(1)
  })
})

describe('the line', () => {
  const location = { distance: undefined, href: '/areas/10/parking/edit', pin: 'missing' } as const

  it('keeps the pill beside the location link, never inside it', async () => {
    await show(held(3.4), { location })
    const [place, pill] = screen.getAllByRole('link')
    expect(place.getAttribute('href')).toBe('/areas/10/parking/edit')
    expect(place.contains(pill)).toBe(false)
  })

  it('shows the pill alone on a page without a location', async () => {
    await show(held(3.4))
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.queryByText('No location set')).toBeNull()
  })

  it('has one height with the forecast on, whether or not a pill shows', async () => {
    const line = (container: HTMLElement) => container.firstElementChild?.className
    env.online = false
    const empty = line(await show())
    cleanup()
    fake = fakeTables()
    expect(line(await show(held(3.4)))).toBe(empty)
    expect(empty).toMatch(/min-h-/)
  })

  it('is the location line as it was with the forecast off', async () => {
    env.forecast = false
    const markup = (container: HTMLElement) => container.innerHTML.replaceAll('<!---->', '').replaceAll('<!---->', '')
    const line = markup(await show(held(3.4), { location }))
    cleanup()
    expect(line).toBe(markup(render(GeolocationMeta, location).container))
  })
})
