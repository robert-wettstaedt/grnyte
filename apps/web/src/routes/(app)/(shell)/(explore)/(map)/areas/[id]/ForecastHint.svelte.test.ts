import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import ForecastHint from './ForecastHint.svelte'

const region = vi.hoisted(() => ({ forecast: false, permissions: ['region.admin'], synced: true }))

vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0 }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({
    userRegions: [
      { permissions: region.permissions, regionFk: 3, settings: { forecast: region.forecast }, synced: region.synced },
      { permissions: ['region.admin'], regionFk: 4, settings: { forecast: false }, synced: true },
    ],
  }),
}))

beforeEach(() => {
  localStorage.clear()
  Object.assign(region, { forecast: false, permissions: ['region.admin'], synced: true })
})

const link = () => screen.queryByRole('link', { name: 'See how it works' })

it('leads an admin of a region with the forecast off to its switch', () => {
  render(ForecastHint, { regionFk: 3 })

  expect(link()?.getAttribute('href')).toBe('/regions/3/forecast')
})

it('stays away on this device once dismissed, on other areas and in other regions too', async () => {
  const first = render(ForecastHint, { regionFk: 3 })
  await fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
  await vi.waitFor(() => expect(link()).toBeNull())
  first.unmount()

  render(ForecastHint, { regionFk: 4 })
  expect(link()).toBeNull()
})

it.each([
  ['a member who is not an admin', { permissions: ['region.read'] }],
  ['a region with the forecast on', { forecast: true }],
  ['a region whose settings are not on the device yet', { synced: false }],
])('never shows to %s', (_, state) => {
  Object.assign(region, state)
  render(ForecastHint, { regionFk: 3 })

  expect(link()).toBeNull()
})
