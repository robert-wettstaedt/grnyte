/** The forecast screen's body, over the rows a device holds. */
import { setUnitPreference } from '$lib/ui/i18n/units.svelte'
import { fireEvent, render, screen, within } from '@testing-library/svelte'
import { flushSync } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { device, NOW, resetDevice, wire } from '../model/device.fixture.svelte'
import { forecastRows, HOUR } from '../model/resources.fixture'
import ForecastBody from './ForecastBody.svelte'

vi.hoisted(() =>
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, matches: true, removeEventListener() {} })),
)

const { at, daily, hour, hourly, link } = forecastRows(NOW)
const DAYS = [
  daily(
    '2026-12-21',
    { fetched_at: at(-3 * HOUR) },
    { sunrise: '2026-12-21T07:09:00Z', sunset: '2026-12-21T15:34:00Z' },
  ),
  daily('2026-12-22', {}, { high: 9, score: 4.4 }),
  daily('2026-12-23', {}, { score: null }),
]

async function settled() {
  await new Promise((resolve) => setTimeout(resolve, 20))
  flushSync()
}
async function show(records: object[], links: object[] = [link({ area_fk: 10 })]) {
  wire.tables.seed({ forecast_links: links, forecast_records: records } as Parameters<typeof wire.tables.seed>[0])
  const { container } = render(ForecastBody, { id: 10, kind: 'area', regionFk: 1 })
  wire.tables.ready()
  await settled()
  return container
}
/** The hour that the chart shows the values of, as a screen reader hears it. */
const chart = () => screen.getByRole('slider', { name: 'Today by the hour' })
const picked = () => chart().getAttribute('aria-valuetext')

beforeEach(() => {
  resetDevice()
  setUnitPreference('metric')
})
afterEach(() => setUnitPreference(null))

describe('the forecast screen', () => {
  it('shows a value the service marks unavailable as unavailable, never as zero', async () => {
    const empty = { humidity: null, rain: null, temperature: null, wind: null }
    await show([
      hourly({}, [hour('2026-12-21T09:00:00Z', null, empty)]),
      daily('2026-12-21', {}, { high: null, low: null, score: null }),
    ])

    expect(picked()).toBe(
      '10 AM, Score not available, Temperature not available, Humidity not available, Rain not available, Wind not available',
    )
    expect(within(screen.getByRole('group')).getAllByText('not available')).toHaveLength(5)
    expect(within(screen.getByRole('listitem')).getAllByText('not available')).toHaveLength(3)
  })

  it('shows the crag, the running hour, the sun, the days, the hours, when each was fetched, and the source', async () => {
    const container = await show([hourly(), ...DAYS])

    expect(screen.getByRole('heading', { name: 'Testing Slab' })).toBeTruthy()
    expect(container.textContent).toContain('Sunrise 8:09')
    expect(container.textContent).toContain('Sunset 4:34')
    const cards = screen.getAllByRole('listitem')
    expect(cards.map((card) => card.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Today 3.0 High 6°C Low -1°C',
      'Tue 4.4 High 9°C Low -1°C',
      'Wed – not available High 6°C Low -1°C',
    ])
    expect(picked()).toBe('10 AM, Score 3.4, Temperature 4°C, Humidity 60%, Rain 0 mm, Wind 8 km/h')
    expect(screen.getByRole('group').textContent).toContain('10 AM · Now')
    expect(container.textContent).toContain('Hourly values updated 1 hour ago')
    expect(container.textContent).toContain('Daily values updated 3 hours ago')
    expect(screen.getByRole('link', { name: /Data provided by CondiCaster/ }).getAttribute('href')).toBe(
      'https://condicaster.wtf',
    )
    expect(container.textContent).toContain('estimates')
  })

  it('shows the values of the hour that is picked, by key or by touch, and says that it is not now', async () => {
    await show([hourly(), ...DAYS])
    await fireEvent.input(chart(), { target: { value: '0' } })
    expect(picked()).toMatch(/^9 AM, Score 2.1/)
    expect(screen.getByRole('group').textContent).not.toContain('Now')

    const plots = chart().parentElement as HTMLElement
    plots.getBoundingClientRect = () => ({ left: 100, width: 200 }) as DOMRect
    const touch = (type: string, clientX: number, buttons: number) =>
      fireEvent(plots, new PointerEvent(type, { bubbles: true, buttons, clientX, pointerType: 'touch' }))
    await touch('pointerdown', 250, 1)
    expect(picked()).toMatch(/^10 AM/)
    await touch('pointermove', 60, 1)
    expect(picked()).toMatch(/^9 AM/)
    await touch('pointerleave', 60, 0)
    expect(picked()).toMatch(/^9 AM/)
  })

  it('goes back to the running hour when the mouse leaves', async () => {
    await show([hourly(), ...DAYS])
    const plots = chart().parentElement as HTMLElement
    plots.getBoundingClientRect = () => ({ left: 0, width: 200 }) as DOMRect
    const mouse = (type: string) =>
      fireEvent(plots, new PointerEvent(type, { bubbles: true, clientX: 10, pointerType: 'mouse' }))
    await mouse('pointermove')
    expect(picked()).toMatch(/^9 AM/)
    await mouse('pointerleave')
    expect(picked()).toMatch(/^10 AM/)
  })

  it("follows the crag's timezone, not the device's", async () => {
    const timezone = 'Pacific/Auckland'
    const container = await show([
      hourly({ timezone }, [hour('2026-12-21T09:00:00Z', 3.4)]),
      daily('2026-12-21', { timezone }, { sunrise: '2026-12-20T16:58:00Z' }),
    ])
    expect(picked()).toMatch(/^10 PM/)
    expect(container.textContent).toContain('Sunrise 5:58')
  })

  it("shows temperature, wind and rain in the reader's units", async () => {
    setUnitPreference('imperial')
    await show([hourly({}, [hour('2026-12-21T09:00:00Z', 3.4, { rain: 25.4 })]), DAYS[0]])

    expect(picked()).toContain('Temperature 39°F, Humidity 60%, Rain 1 in, Wind 5 mph')
    expect(screen.getByRole('listitem').textContent).toContain('43°F')
  })

  it("shows the service's texts as they are, markup included", async () => {
    const crag_name = '<b>Slab</b> **north**'
    const explanation = '<img src=x onerror=alert(1)> *Dry* [rock](https://example.com)'
    const container = await show([hourly({ crag_name }), daily('2026-12-21', { crag_name }, { explanation })])

    expect(screen.getByRole('heading', { name: crag_name })).toBeTruthy()
    expect(screen.getByText(explanation)).toBeTruthy()
    expect(container.querySelector('b, img, em, a[href*="example"]')).toBeNull()
  })

  it('asks for the day cards too, once, and holds their place', async () => {
    const container = await show([hourly()])
    expect(wire.sent.map(({ args }) => args)).toEqual([{ detail: true, id: 10, kind: 'area' }])
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(3)

    wire.answer.resolve()
    await settled()
    expect(container.querySelector('.animate-pulse')).toBeNull()
    expect(wire.sent).toHaveLength(1)
    expect(chart()).toBeTruthy()
  })

  it('holds the place of the day cards while the device is still reading, below the hours', async () => {
    device.confirmed = false
    const container = await show([hourly()])
    expect(wire.sent).toEqual([])
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(3)
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent?.trim())).toEqual([
      'Today by the hour',
      'The next days',
    ])
  })

  it("keeps the same placeholders from the device's answer to the server's", async () => {
    device.confirmed = false
    const container = await show([hourly()])
    const held = container.querySelector('.animate-pulse')
    device.confirmed = true
    await settled()
    expect(wire.sent).toHaveLength(1)
    expect(container.querySelector('.animate-pulse')).toBe(held)
  })

  it('holds the place of the hours above the days it has', async () => {
    const container = await show(DAYS)
    expect(screen.getAllByRole('heading', { level: 3 })[0].textContent?.trim()).toBe('Today by the hour')
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(1)
    wire.answer.resolve()
    await settled()
    expect(screen.queryByText('Today by the hour')).toBeNull()
  })

  it('says that there is none when the refresh brings none', async () => {
    await show([], [])
    expect(screen.queryByText('No forecast for this place right now.')).toBeNull()
    wire.answer.reject(new Error('503'))
    await settled()
    expect(screen.getByText('No forecast for this place right now.')).toBeTruthy()
  })

  it('shows what the device holds offline, and asks for nothing', async () => {
    Object.assign(device, { confirmed: false, online: false })
    await show([hourly()])
    expect(picked()).toContain('Score 3.4')
    expect(wire.sent).toEqual([])
  })

  it('says offline that the device holds none, not that there is none', async () => {
    Object.assign(device, { confirmed: false, online: false })
    const container = await show([], [])
    expect(screen.queryByText('No forecast for this place right now.')).toBeNull()
    expect(container.textContent).toContain('Not downloaded')
  })

  it("does not say that it is off before the region's settings are here", async () => {
    Object.assign(device, { forecast: false, synced: false })
    const container = await show([], [])
    expect(screen.queryByText('The forecast is switched off in this region.')).toBeNull()
    expect(container.querySelector('[aria-busy="true"], .animate-pulse')).not.toBeNull()
    expect(wire.sent).toEqual([])
  })

  it('asks again when the forecast is switched off and on while it is open', async () => {
    await show([], [])
    wire.answer.resolve()
    await settled()
    expect(wire.sent).toHaveLength(1)
    device.forecast = false
    await settled()
    device.forecast = true
    await settled()
    expect(wire.sent).toHaveLength(2)
  })

  it('says that the forecast is off in the region, and asks for nothing', async () => {
    device.forecast = false
    await show([hourly()], [])
    expect(screen.getByText('The forecast is switched off in this region.')).toBeTruthy()
    expect(screen.queryByRole('slider')).toBeNull()
    expect(wire.sent).toEqual([])
  })
})
