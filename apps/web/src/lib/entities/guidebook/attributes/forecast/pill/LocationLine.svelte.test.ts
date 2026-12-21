/** The line above a page's action buttons, with the pill in it, over the rows a device holds. */
import GeolocationMeta from '$lib/entities/guidebook/attributes/geolocation/model/GeolocationMeta.svelte'
import { cleanup, render, screen, waitFor } from '@testing-library/svelte'
import { flushSync, type ComponentProps } from 'svelte'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { device, NOW, resetDevice, wire } from '../model/device.fixture.svelte'
import { forecastRows, HOUR } from '../model/resources.fixture'
import LocationLine from './LocationLine.svelte'

vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
const toast = vi.hoisted(() => vi.fn())
vi.mock('$lib/ui/context/toast/toast', async (original) => ({ ...(await original<object>()), notifyError: toast }))

const { at, hour, hourly, link: matched } = forecastRows(NOW)
const link = matched({ area_fk: 10 })
const record = (score: null | number, row: object = {}) => hourly(row, [hour(at(-60_000), score)])

type Props = ComponentProps<typeof LocationLine>
/** The line on an area's page, with these rows on the device. */
async function show(rows: { forecast_links?: object[]; forecast_records?: object[] } = {}, props: Partial<Props> = {}) {
  wire.tables.seed(rows as Parameters<typeof wire.tables.seed>[0])
  const { container } = render(LocationLine, { id: 10, kind: 'area', regionFk: 1, ...props })
  wire.tables.ready()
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
  resetDevice()
  toast.mockReset()
})

describe('the pill', () => {
  it("shows the running hour's score as a link to the page's forecast", async () => {
    await show(held(3.4))
    const pill = screen.getByRole('link', { name: 'CondiCaster score 3.4 out of 5, open the forecast' })
    expect(pill.getAttribute('href')).toBe('/areas/10/forecast')
    expect(pill.textContent?.replace(/\s+/g, ' ').trim()).toBe('Forecast 3.4/5')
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
    expect(screen.getByRole('link').querySelector('[style]')?.getAttribute('style')).toContain(
      `var(--forecast-${band})`,
    )
  })

  it('still leads to the forecast for an hour without a score', async () => {
    await show(held(null))
    const pill = screen.getByRole('link', { name: 'No CondiCaster score for this hour, open the forecast' })
    expect(pill.getAttribute('href')).toBe('/areas/10/forecast')
    expect(pill.textContent?.trim()).toBe('Forecast')
  })
})

describe('the refresh', () => {
  it.each<[string, () => void, Parameters<typeof show>[0], Partial<Props>]>([
    ['offline', () => (device.online = false), {}, {}],
    ['with the forecast off', () => (device.forecast = false), {}, {}],
    ['while nothing is due', () => {}, held(3.4), {}],
    ['before the rows on the device are the latest', () => (device.confirmed = false), {}, {}],
    ['for a page made on this device and not uploaded', () => {}, {}, { id: -3 }],
  ])('is not asked for %s', async (_, given, rows, props) => {
    given()
    const container = await show(rows, props)
    expect(wire.sent).toEqual([])
    expect(placeholder(container)).toBeNull()
  })

  it('is asked for once, for the summary', async () => {
    await show()
    wire.answer.resolve()
    await wire.answer.promise
    flushSync()
    expect(wire.sent).toEqual([{ args: { detail: false, id: 10, kind: 'area' }, name: 'forecast.refresh' }])
  })

  it('is asked for again on another page in the same place', async () => {
    const { rerender } = render(LocationLine, { id: 10, kind: 'area', regionFk: 1 })
    wire.tables.ready()
    await waitFor(() => expect(wire.sent).toHaveLength(1))
    await rerender({ id: 11 })
    await waitFor(() => expect(wire.sent.at(-1)?.args).toEqual({ detail: false, id: 11, kind: 'area' }))
  })

  it.each([
    ['once what came is due again', 2 * HOUR],
    ['the next day, when nothing it holds is of today', 24 * HOUR],
  ])('is asked for again on a page left open %s', async (_, later) => {
    await show()
    wire.tables.seed(held(4.4) as Parameters<typeof wire.tables.seed>[0])
    wire.answer.resolve()
    await screen.findByRole('link')
    expect(wire.sent).toHaveLength(1)
    device.now += later
    await waitFor(() => expect(wire.sent).toHaveLength(2))
  })

  it.each([
    ['nothing', null],
    ['an old record', [hour(at(-60_000), 3.4)]],
  ])('that fails is not repeated when its claim lapses, with %s on the device', async (_, data) => {
    // The server claims the record for a minute before it asks CondiCaster, and a failed fetch leaves the claim.
    const record = hourly({ fetched_at: data && at(-7 * HOUR), refresh_after: at(-1) }, data)
    await show({ forecast_links: [link], forecast_records: [record] })
    expect(wire.sent).toHaveLength(1)
    for (let minute = 1; minute <= 3; minute++) {
      const refresh_after = new Date(device.now + 60_000).toISOString()
      wire.tables.seed({ forecast_records: [{ ...record, refresh_after }] } as Parameters<typeof wire.tables.seed>[0])
      wire.answer.reject(new Error('503'))
      await new Promise((resolve) => setTimeout(resolve, 20))
      device.now += 61_000
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    expect(wire.sent).toHaveLength(1)
  })

  it("holds no place on a page that asked for nothing, while another page's runs", async () => {
    wire.tables.seed({ forecast_links: [matched({ area_fk: 11 }, { crag_id: null })] } as Parameters<
      typeof wire.tables.seed
    >[0])
    const { container, rerender } = render(LocationLine, { id: 10, kind: 'area', regionFk: 1 })
    wire.tables.ready()
    await waitFor(() => expect(placeholder(container)).not.toBeNull())
    await rerender({ id: 11 })
    await waitFor(() => expect(placeholder(container)).toBeNull())
    expect(wire.sent).toHaveLength(1)
  })

  it('holds the place of the pill, which ends with it when nothing comes', async () => {
    const container = await show()
    expect(placeholder(container)).not.toBeNull()
    wire.answer.resolve()
    await waitFor(() => expect(placeholder(container)).toBeNull())
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('gives its place to the pill when the rows arrive', async () => {
    const container = await show()
    wire.tables.seed(held(4.4) as Parameters<typeof wire.tables.seed>[0])
    expect((await screen.findByRole('link')).textContent).toContain('4.4')
    expect(placeholder(container)).toBeNull()
  })

  it('leaves the pill it has in place while it runs', async () => {
    const container = await show(held(3.4, { refresh_after: at(-1) }))
    expect(wire.sent).toHaveLength(1)
    expect(screen.getByRole('link').textContent).toContain('3.4')
    expect(placeholder(container)).toBeNull()
  })

  it('that fails ends quietly', async () => {
    const container = await show()
    wire.answer.reject(new Error('503'))
    await waitFor(() => expect(placeholder(container)).toBeNull())
    expect(toast).not.toHaveBeenCalled()
    expect(wire.sent).toHaveLength(1)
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
    const line = (container: HTMLElement) => container.querySelector('[class*="min-h-"]')?.className
    device.online = false
    const empty = line(await show())
    cleanup()
    resetDevice()
    expect(line(await show(held(3.4)))).toBe(empty)
    expect(empty).toBeTruthy()
  })

  it.each([
    ['beside a distance', { distance: '1.2 km', pin: 'set' }, false],
    ['below a note that leaves no room beside it', { distance: '1.2 km', pin: 'estimated' }, true],
  ] as const)('puts the pill %s', async (_, location, below) => {
    const container = await show(held(3.4), { location })
    expect(container.firstElementChild?.classList.contains('flex-col')).toBe(below)
  })

  it('is the location line as it was with the forecast off', async () => {
    device.forecast = false
    const markup = (container: HTMLElement) => container.innerHTML.replaceAll('<!---->', '').replaceAll('<!---->', '')
    const line = markup(await show(held(3.4), { location }))
    cleanup()
    expect(line).toBe(markup(render(GeolocationMeta, location).container))
  })
})
