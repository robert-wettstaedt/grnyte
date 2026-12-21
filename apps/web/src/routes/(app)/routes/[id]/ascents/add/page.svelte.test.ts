import '$lib/components/forms/core/screen.fixture'
import { forecastRows } from '$lib/entities/guidebook/attributes/forecast/model/resources.fixture'
import { fakeTables } from '$lib/sync/powersync/live/tables.fixture'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const createAscent = vi.hoisted(() => vi.fn((..._: unknown[]): Promise<unknown> => Promise.resolve({ data: {} })))
const LOGGED = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d80'
const engine = vi.hoisted(() => ({
  dismissRefusal: vi.fn(),
  kept: [] as unknown[],
  requeueRefusal: vi.fn(async () => {}),
  restore: null as null | string,
}))

vi.mock('$app/state', () => ({
  page: {
    data: {},
    params: { id: '4' },
    get url() {
      return new URL(
        `http://localhost/routes/4/ascents/add${engine.restore == null ? '' : `?restore=${engine.restore}`}`,
      )
    },
  },
}))
vi.mock('$lib/entities/guidebook/block/model/resources.svelte', () => ({
  blockDetail: () => ({ data: { areas: [], id: 3, name: 'Boulder 23', regionFk: 2 }, phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/guidebook/route/model/resources.svelte', () => ({
  routeDetail: () => ({
    data: { blockFk: 3, id: 4, name: 'Karma', regionFk: 2, uuid: '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d81' },
    phase: { kind: 'answered' },
  }),
}))
vi.mock('@grnyte/shared/entities/logbook/ascent/permissions', () => ({ canLogAscent: () => true }))
vi.mock('$lib/entities/logbook/ascent/write/writes', () => ({ createAscent }))
vi.mock('$lib/components/shell/page/Breadcrumb.svelte', () => ({ CRUMB_LINK: '', default: () => {} }))
vi.mock('$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/file/upload/dropzone/MediaDropZone.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/file/upload/upload-manager.svelte', () => ({ finalizeMediaUploads: vi.fn() }))
vi.mock('$lib/ui/connectivity/engine', () => ({
  awaitsServer: () => false,
  dismissRefusal: engine.dismissRefusal,
  refusals: () => engine.kept,
  refusalsAnswered: () => true,
  requeueRefusal: engine.requeueRefusal,
}))
vi.mock('$lib/ui/navigation/navigation.svelte', async (original) => ({
  ...(await original<object>()),
  exit: vi.fn(),
  syncSearchParams: vi.fn(),
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({
    grades: [],
    gradingScale: 'FB',
    regions: [],
    user: { id: 7 },
    userRegions: [{ permissions: [], regionFk: 2, settings: { forecast: device.forecast }, synced: device.synced }],
  }),
}))
// The forecast's rows on the device, with the stream never confirmed: the form must not wait for the sync.
const device = vi.hoisted(() => ({
  forecast: true,
  reads: 0,
  synced: true,
  tables: undefined as unknown as { collections: object },
}))
vi.mock('$lib/sync/powersync/db/db.svelte', async (original) => ({
  ...(await original<object>()),
  ...(await import('$lib/sync/powersync/live/tables.fixture')).openDatabase(() => false),
}))
vi.mock('$lib/sync/powersync/live/collections', () => ({
  collections: () =>
    new Proxy(device.tables.collections, {
      get: (tables, name) => {
        if (name === 'forecast_links') device.reads++
        return Reflect.get(tables, name)
      },
    }),
}))
const write = vi.hoisted(() => vi.fn())
vi.mock('$lib/sync/write/write', () => ({ write }))

const { hour, hourly, link } = forecastRows(new Date().toISOString())
/** The block's match and its crag's running hour. */
const forecast = (temperature: number, humidity: number) => ({
  forecast_links: [link({ block_fk: 3 }, { region_fk: 2 })],
  forecast_records: [
    hourly({ region_fk: 2, timezone: 'UTC' }, [
      hour(`${new Date().toISOString().slice(0, 13)}:00:00Z`, 3, { humidity, temperature }),
    ]),
  ],
})
function onDevice(rows: Record<string, unknown[]>) {
  const tables = fakeTables()
  tables.seed({ blocks: [{ area_fk: 10, id: 'b-3', nid: 3 }], ...rows } as Parameters<typeof tables.seed>[0])
  for (const name of ['forecast_links', 'forecast_records'] as const) void tables.collections[name]
  tables.ready()
  device.tables = tables
}
/** Opened from the notice of a refused ascent that held `logged`. */
function reopen(logged: object) {
  engine.restore = 'w1'
  engine.kept = [{ args: JSON.stringify(logged), dependents: 1, id: 'w1' }]
}
/** Presses Save, once the form is there, and answers what was sent. */
async function save() {
  await fireEvent.click(await screen.findByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(createAscent).toHaveBeenCalled())
  return createAscent.mock.lastCall?.[0]
}
const field = (label: RegExp) => screen.queryByLabelText<HTMLInputElement>(label)?.value

beforeEach(() => {
  engine.restore = null
  engine.kept = []
  createAscent.mockClear()
  write.mockClear()
  Object.assign(device, { forecast: true, reads: 0, synced: true })
  onDevice({})
  engine.dismissRefusal.mockClear()
  engine.requeueRefusal.mockClear()
})

it('reopens a refused ascent with what it logged, and saving it again sends it under its own id, then what waited', async () => {
  const logged = { dateTime: '2026-10-01', routeId: '4', type: 'redpoint', uuid: LOGGED }
  reopen(logged)
  render(Page)

  expect(await save()).toMatchObject({ type: 'redpoint', uuid: LOGGED })
  await vi.waitFor(() => expect(engine.requeueRefusal).toHaveBeenCalledWith('w1'))
  expect(engine.dismissRefusal).not.toHaveBeenCalled()
})

it("starts with the hour's temperature and humidity, asks for no refresh, and saves what the picker takes", async () => {
  onDevice(forecast(-12, 70))
  render(Page)
  await screen.findByRole('button', { name: 'Save' })
  await vi.waitFor(() => expect(field(/^Humidity \(/)).toBe('70'))
  expect(field(/^Temperature \(/)).toBe('')

  await fireEvent.click(screen.getByRole('radio', { name: /Flash/ }))
  expect(await save()).toMatchObject({ humidity: '70', temperature: '' })
  expect(write).not.toHaveBeenCalled()
})

it('opens without the forecast when the device holds none, before the sync has finished', async () => {
  render(Page)
  await screen.findByText('Karma')
  expect(device.reads).toBeGreaterThan(0)
  expect(field(/^Humidity \(/)).toBeUndefined()
  expect(screen.queryByText(/not found/i)).toBeNull()
})

it('opens without the forecast when reading it fails', async () => {
  device.tables = {
    collections: new Proxy(device.tables.collections, {
      get: (tables, name) => {
        if (name === 'forecast_links') throw new Error('unreadable')
        return Reflect.get(tables, name)
      },
    }),
  }
  render(Page)
  await screen.findByText('Karma')
  expect(device.reads).toBe(1)
})

it('does not look for a forecast that is switched off', async () => {
  device.forecast = false
  onDevice(forecast(8, 62))
  render(Page)
  await screen.findByText('Karma')
  expect(field(/^Humidity \(/)).toBeUndefined()
  expect(device.reads).toBe(0)
})

it("starts with the hour's values before the region's settings are here, which then read as off", async () => {
  Object.assign(device, { forecast: false, synced: false })
  onDevice(forecast(8, 62))
  render(Page)
  await screen.findByText('Karma')
  expect(field(/^Humidity \(/)).toBe('62')
})

it('fills in nothing for a refused ascent in which they were cleared', async () => {
  onDevice(forecast(8, 62))
  reopen({ routeId: '4', type: 'redpoint', uuid: LOGGED })
  render(Page)
  await screen.findByText('Karma')
  expect(field(/^Humidity \(/)).toBeUndefined()
  expect(device.reads).toBe(0)
})
