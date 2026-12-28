import '$lib/components/forms/core/screen.fixture'
import { createFormStore } from '$lib/components/forms/core/store.svelte'
import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
import { blockActionSchema } from '@grnyte/shared/entities/guidebook/block/schema'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import BlockForm from './BlockForm.svelte'

// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('../geolocation/BlockGeolocationField.svelte', async () => ({
  default: (await import('../geolocation/BlockGeolocationField.fixture.svelte')).default,
}))
vi.mock('$lib/map/picker/GeolocationPickerScreen.svelte', async () => ({
  default: (await import('../geolocation/GeolocationPickerScreen.fixture.svelte')).default,
}))
vi.mock('$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('$lib/map/explore/exploreData.svelte', () => ({
  createAreaPickerMapData: () => ({ areaExtent: undefined, mapData: {} }),
}))
vi.mock('$lib/map/locate/userLocation.svelte', () => ({ userLocation: () => ({ current: undefined }) }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/ui/navigation/navigation.svelte', async (original) => ({ ...(await original<object>()), exit: vi.fn() }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ regions: [], user: { id: 7 }, userRegions: [] }),
}))

const seeded = { lat: 49.1, long: 11.5 }

function renderForm(
  onLocationCommit?: (...args: unknown[]) => void,
  restoredPin?: { estimated: boolean; lat: number; long: number },
) {
  const submit = vi.fn(async (..._: unknown[]) => ({}))
  const store = createFormStore(blockActionSchema)
  store.fields.set({ description: '', id: '3', name: 'Ufo' })
  render(BlockForm, {
    area: { areas: [], id: 2, name: 'Sektor', regionFk: 1 } as unknown as AreaDetail,
    cancelTo: '/blocks/3',
    editing: true,
    initialEstimated: false,
    initialLocation: seeded,
    initialStep: onLocationCommit == null ? 'form' : 'pin',
    onLocationCommit,
    restoredPin,
    seedKey: 3,
    store,
    submit,
    submitLabel: 'Save',
    title: 'Edit block',
  })
  return submit
}

const save = async (submit: ReturnType<typeof renderForm>) => {
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(submit).toHaveBeenCalled())
  return submit.mock.calls[0][1]
}

it('names no pin when the pin is untouched', async () => {
  const submit = renderForm()

  expect(await save(submit)).toEqual({})
})

it('sends the seeded pin when the pin changed', async () => {
  const submit = renderForm()
  await fireEvent.click(screen.getByRole('button', { name: 'Toggle estimate' }))

  expect(await save(submit)).toEqual({ pin: { estimated: false, ...seeded } })
})

it('sends the seeded pin when the pin was removed', async () => {
  const submit = renderForm()
  await fireEvent.click(screen.getByRole('button', { name: 'Remove pin' }))
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  // An unlocated save asks first; confirm it.
  await fireEvent.click(await screen.findByRole('button', { name: 'Save without location' }))
  await vi.waitFor(() => expect(submit).toHaveBeenCalled())

  expect(submit.mock.calls[0][1]).toEqual({ pin: { estimated: false, ...seeded } })
})

it('shows a restored pin and sends the pin it loaded as `was`', async () => {
  const submit = renderForm(undefined, { estimated: true, lat: 49.2, long: 11.6 })

  expect(await save(submit)).toEqual({ pin: { estimated: false, ...seeded } })
  expect(submit.mock.calls[0][0]).toMatchObject({ estimated: 'true', lat: '49.2', long: '11.6' })
})

it('sends a seeded pin the sync engine can freeze', async () => {
  const submit = renderForm()
  await fireEvent.click(screen.getByRole('button', { name: 'Toggle estimate' }))
  const { pin } = (await save(submit)) as { pin: object }

  expect(() => Object.freeze(pin)).not.toThrow()
})

it('commits a move with the loaded spot as `was`, which names no estimate', async () => {
  const onLocationCommit = vi.fn()
  renderForm(onLocationCommit)
  await fireEvent.click(screen.getByRole('button', { name: 'Done' }))

  expect(onLocationCommit).toHaveBeenCalledWith({ lat: 49.3, long: 11.7 }, seeded)
  expect(() => Object.freeze(onLocationCommit.mock.calls[0][1])).not.toThrow()
})
