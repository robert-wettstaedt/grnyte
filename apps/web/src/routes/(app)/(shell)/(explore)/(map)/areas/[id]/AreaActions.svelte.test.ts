/** What the line above the area page's action buttons says about its location, beside the forecast. */
import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
import { toDisplayName } from '$lib/entities/ref/displayName'
import { fakeTables } from '$lib/sync/powersync/live/tables.fixture'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import AreaActions from './AreaActions.svelte'

vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({
    user: { id: 1 },
    userRegions: [{ permissions: [], regionFk: 1, settings: { forecast: true } }],
  }),
}))
// jsdom has no matchMedia, which an import reads; `matches` is what a reader who wants no motion answers.
vi.hoisted(() =>
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, matches: true, removeEventListener() {} })),
)
vi.mock('$lib/sync/powersync/db/db.svelte', async (original) => ({
  ...(await original<object>()),
  ...(await import('$lib/sync/powersync/live/tables.fixture')).openDatabase(),
}))
const fake = fakeTables()
vi.mock('$lib/sync/powersync/live/collections', () => ({ collections: () => fake.collections }))

const at = (offset: number) => new Date(Date.now() + offset).toISOString()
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
  const { container } = render(AreaActions, {
    area: { ...area, type },
    blockCount: 0,
    destination: undefined,
    locating: false,
    location: { distance: undefined, isHere: false },
    save: { count: 0, pending: false, saved: false, toggle: async () => {} },
  })
  if (type === 'area') {
    fake.seed({
      forecast_links: [
        { area_fk: 10, crag_id: 7, fixture: 0, id: 'l-1', nid: 1, recheck_after: at(DAY_MS), region_fk: 1 },
      ],
      forecast_records: [
        {
          crag_id: 7,
          crag_name: 'Testing Slab',
          data: JSON.stringify([{ at: at(-60_000), score: 3.4 }]),
          date: at(0).slice(0, 10),
          fetched_at: at(-60_000),
          fixture: 0,
          id: 'f-1',
          nid: 1,
          refresh_after: at(DAY_MS),
          region_fk: 1,
          resolution: 'hourly',
        },
      ],
    })
  }
  fake.ready()
  expect((await screen.findByRole('link', { name: /CondiCaster score 3\.4/ })).getAttribute('href')).toBe(
    '/areas/10/forecast',
  )
  expect(screen.queryAllByText('No location set')).toHaveLength(missing)
  expect(container.querySelectorAll('a a')).toHaveLength(0)
})
