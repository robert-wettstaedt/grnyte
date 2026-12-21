import '$lib/components/forms/core/screen.fixture'
import { render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const viewer = vi.hoisted(() => ({ forecast: false, permissions: ['region.read'], synced: true }))
const answered = { data: undefined, error: undefined, phase: { empty: true, kind: 'answered' } }

vi.mock('$app/state', () => ({
  page: { data: {}, params: { regionId: '3' }, url: new URL('http://localhost/regions/3') },
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({
    user: { id: 7 },
    userRegions: [
      {
        name: 'Frankenjura',
        permissions: viewer.permissions,
        regionFk: 3,
        settings: { forecast: viewer.forecast, mapLayers: [], tags: [] },
        synced: viewer.synced,
      },
    ],
  }),
}))
vi.mock('$lib/entities/membership/region/model/resources.svelte', () => ({
  regionDetail: () => ({
    ...answered,
    data: { createdAt: undefined, id: 3, maxMembers: 10, name: 'Frankenjura', owner: { id: 1, name: 'Ana' } },
    phase: { empty: false, kind: 'answered' },
  }),
  regionMemberList: () => ({ ...answered, data: [] }),
}))
vi.mock('$lib/entities/membership/region/write/regions.remote', () => ({ listRegionInvitations: () => ({}) }))
vi.mock('$lib/entities/moderation/report/write/reports.remote', () => ({ listRegionReports: () => ({}) }))

/** The forecast's row, whether it is a link or plain. */
const row = () => screen.getByText('Forecast').closest('a, div')

it.each([
  [false, 'Off'],
  [true, 'On'],
])('tells a member who is not an admin whether the forecast is on (%s), without a way to change it', (on, state) => {
  Object.assign(viewer, { forecast: on, permissions: ['region.read'] })
  render(Page)

  expect(row()?.textContent).toContain(state)
  expect(screen.queryByRole('link', { name: /Forecast/ })).toBeNull()
})

it('leads an admin to the switch', () => {
  Object.assign(viewer, { forecast: true, permissions: ['region.read', 'region.admin'] })
  render(Page)

  expect(screen.getByRole('link', { name: /Forecast\s*On/ }).getAttribute('href')).toBe('/regions/3/forecast')
})

it('does not say Off before the region is on the device', () => {
  Object.assign(viewer, { forecast: false, permissions: ['region.read'], synced: false })
  render(Page)

  expect(row()?.textContent).not.toContain('Off')
})
