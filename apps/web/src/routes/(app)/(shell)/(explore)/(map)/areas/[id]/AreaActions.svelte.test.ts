/** What the line above the area page's action buttons says about its location, beside the forecast. */
import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
import { NOW, resetDevice, wire } from '$lib/entities/guidebook/attributes/forecast/model/device.fixture.svelte'
import { forecastRows } from '$lib/entities/guidebook/attributes/forecast/model/resources.fixture'
import { toDisplayName } from '$lib/entities/ref/displayName'
import { render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import AreaActions from './AreaActions.svelte'

// jsdom has no matchMedia, which an import reads; `matches` is what a reader who wants no motion answers.
vi.hoisted(() =>
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, matches: true, removeEventListener() {} })),
)

const { hourly, link } = forecastRows(NOW)
const area: AreaDetail = {
  areas: [],
  createdAt: undefined,
  createdBy: 1,
  description: '',
  geoPaths: [],
  id: 10,
  name: toDisplayName('Forest'),
  parentFk: undefined,
  parkingLocations: [],
  pending: false,
  rawName: 'Forest',
  regionFk: 1,
  type: 'area',
  uuid: 'area-10',
}

it.each([
  ['an area', 'area', 0],
  ['a sector', 'sector', 1],
] as const)('shows the pill on %s, and a missing location only on a sector', async (_, type, missing) => {
  resetDevice()
  const { container } = render(AreaActions, {
    area: { ...area, type },
    blockCount: 0,
    destination: undefined,
    locating: false,
    location: { distance: undefined, isHere: false },
    save: { count: 0, pending: false, saved: false, toggle: async () => {} },
  })
  wire.tables.seed({ forecast_links: [link({ area_fk: 10 })], forecast_records: [hourly()] })
  wire.tables.ready()
  expect((await screen.findByRole('link', { name: /CondiCaster score 3\.4/ })).getAttribute('href')).toBe(
    '/areas/10/forecast',
  )
  expect(screen.queryAllByText('No location set')).toHaveLength(missing)
  expect(container.querySelectorAll('a a')).toHaveLength(0)
})
