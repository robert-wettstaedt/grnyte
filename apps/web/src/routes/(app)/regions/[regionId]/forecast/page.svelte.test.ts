import '$lib/components/forms/core/screen.fixture'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const setRegionForecast = vi.hoisted(() => vi.fn(async (..._: unknown[]): Promise<unknown> => ({})))
const notifyError = vi.hoisted(() => vi.fn())
const viewer = vi.hoisted(() => ({ permissions: ['region.admin'], synced: true }))

vi.mock('$app/state', () => ({
  page: { data: {}, params: { regionId: '3' }, url: new URL('http://localhost/regions/3/forecast') },
}))
vi.mock('$lib/entities/membership/region/write/writes', () => ({ setRegionForecast }))
vi.mock('$lib/ui/context/toast/toast', async (original) => ({ ...(await original<object>()), notifyError }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({
    user: { id: 7 },
    userRegions: [
      {
        name: 'Frankenjura',
        permissions: viewer.permissions,
        regionFk: 3,
        settings: { forecast: false, mapLayers: [], tags: [] },
        synced: viewer.synced,
      },
    ],
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(viewer, { permissions: ['region.admin'], synced: true })
})

const theSwitch = () => screen.getByRole<HTMLInputElement>('checkbox')

it('says what is sent and where the data comes from, beside the switch', () => {
  render(Page)

  expect(theSwitch().checked).toBe(false)
  expect(screen.getByText(/nearby public crag on CondiCaster/).textContent).toMatch(
    /rounded to about 10 km.*never sends an exact location or anything about members/,
  )
  expect(screen.getByRole('link', { name: 'Data provided by CondiCaster' })).toBeTruthy()
})

it('switches the forecast on for this region', async () => {
  render(Page)
  await fireEvent.click(theSwitch())

  expect(setRegionForecast).toHaveBeenCalledExactlyOnceWith(3, true)
  expect(theSwitch().checked).toBe(true)
})

it('goes back to off when the server refuses', async () => {
  setRegionForecast.mockRejectedValueOnce(new Error('refused'))
  render(Page)
  await fireEvent.click(theSwitch())

  await vi.waitFor(() => expect(notifyError).toHaveBeenCalled())
  await vi.waitFor(() => expect(theSwitch().checked).toBe(false))
})

it('shows no switch to a member who is not an admin', () => {
  viewer.permissions = ['region.read']
  render(Page)

  expect(screen.queryByRole('checkbox')).toBeNull()
  expect(screen.getByRole('link', { name: 'View region' })).toBeTruthy()
})

it('waits for the region, whose setting reads as off until then', () => {
  viewer.synced = false
  render(Page)

  expect(screen.queryByRole('checkbox')).toBeNull()
})
