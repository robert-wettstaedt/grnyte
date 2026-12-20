import '$lib/components/forms/core/screen.fixture'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const updateRegion = vi.hoisted(() => vi.fn(async (..._: unknown[]): Promise<unknown> => ({})))
const region = vi.hoisted(() => ({ name: 'Frankenjura' }))

vi.mock('$app/state', () => ({
  page: { data: {}, params: { regionId: '3' }, url: new URL('http://localhost/regions/3/name') },
}))
vi.mock('$lib/entities/membership/region/write/writes', () => ({ updateRegion }))
// Read live, so another admin's rename reaches the open form.
vi.mock('$lib/entities/membership/region/admin/adminScreen.svelte', () => ({
  regionAdminScreen: () => ({
    isAdmin: true,
    get membership() {
      return { name: region.name, regionFk: 3, synced: true }
    },
    regionId: 3,
  }),
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ regions: [], user: { id: 7 }, userRegions: [] }),
}))
vi.mock('$lib/ui/navigation/navigation.svelte', async (original) => ({
  ...(await original<object>()),
  exit: vi.fn(),
}))

beforeEach(() => {
  updateRegion.mockReset()
  updateRegion.mockResolvedValue({})
  region.name = 'Frankenjura'
})

const save = async (calls: number) => {
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateRegion).toHaveBeenCalledTimes(calls))
  return updateRegion.mock.lastCall as [Record<string, unknown>, Record<string, unknown>]
}

it('sends the seeded name as `was` when the name changed', async () => {
  render(Page)
  await fireEvent.input(await screen.findByLabelText('Region name'), { target: { value: 'Fränkische Schweiz' } })

  expect(await save(1)).toEqual([{ id: '3', name: 'Fränkische Schweiz' }, { name: 'Frankenjura' }])
})

it('keeps the typed name on a conflict, and Mine saves over the stored one', async () => {
  updateRegion.mockRejectedValueOnce({
    body: { conflicts: [{ at: null, by: null, field: 'name' }], field: 'name', message: 'queued_fieldChanged' },
  })
  render(Page)
  const name = (await screen.findByLabelText('Region name')) as HTMLInputElement
  await fireEvent.input(name, { target: { value: 'Fränkische Schweiz' } })
  await save(1)
  // Another admin's rename reaches the device.
  region.name = 'Nördliche Frankenalb'

  expect(await screen.findByRole('radio', { name: 'Mine' })).toBeTruthy()
  expect(name.value).toBe('Fränkische Schweiz')

  expect(await save(2)).toEqual([{ id: '3', name: 'Fränkische Schweiz' }, { name: 'Nördliche Frankenalb' }])
})
