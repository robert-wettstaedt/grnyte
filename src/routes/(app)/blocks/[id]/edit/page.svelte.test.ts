import '$lib/forms/screen.fixture'
import { exit } from '$lib/state/navigation.svelte'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import BlockEditor from '../BlockEditor.svelte'
import Page from './+page.svelte'

const updateBlock = vi.hoisted(() => vi.fn(async (..._: unknown[]) => ({})))
const setBlockLocation = vi.hoisted(() => vi.fn(async (..._: unknown[]): Promise<object> => ({})))
const engine = vi.hoisted(() => ({ dismissRefusal: vi.fn(), refusals: vi.fn((): unknown[] => []) }))

vi.mock('$app/state', () => ({
  page: { data: {}, params: { id: '3' }, url: new URL('http://localhost/blocks/3/edit?restore=w1') },
}))
vi.mock('$lib/entities/block/resources.svelte', () => ({
  blockDetail: () => ({
    data: {
      areas: [{ id: 2 }],
      description: '',
      geolocation: { estimated: false, lat: 49.1, long: 11.5 },
      id: 3,
      pending: false,
      rawName: 'Ufo',
    },
    phase: { kind: 'answered' },
  }),
}))
vi.mock('$lib/entities/area/resources.svelte', () => ({
  areaDetail: () => ({ data: { areas: [], id: 2, name: 'Sektor', regionFk: 1 }, phase: { kind: 'answered' } }),
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/entities/block/BlockLocationField.svelte', async () => ({
  default: (await import('$lib/entities/block/BlockLocationField.fixture.svelte')).default,
}))
vi.mock('$lib/map/picker/LocationPickerScreen.svelte', async () => ({
  default: (await import('$lib/entities/block/LocationPickerScreen.fixture.svelte')).default,
}))
vi.mock('$lib/components/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('$lib/map/explore/exploreData.svelte', () => ({
  createAreaPickerMapData: () => ({ areaExtent: undefined, mapData: {} }),
}))
vi.mock('$lib/map/geolocation.svelte', () => ({ userLocation: () => ({ current: undefined }) }))
vi.mock('$lib/entities/block/permissions', () => ({ canEditBlock: () => true }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/entities/block/writes', () => ({ setBlockLocation, updateBlock }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/state/engine', () => ({
  awaitsServer: () => false,
  dismissRefusal: engine.dismissRefusal,
  refusals: engine.refusals,
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/state/navigation.svelte', async (original) => ({ ...(await original<object>()), exit: vi.fn() }))
vi.mock('$lib/state/global.svelte', () => ({
  getGlobalState: () => ({ regions: [], user: { id: 7 }, userRegions: [] }),
}))

it('restores a refused rename and a later pin move over the device row, and dismisses the notice on save', async () => {
  const rename = { description: '', id: '3', lat: '49.1', long: '11.5', name: 'Ufo links', was: { name: 'Ufo' } }
  const move = { id: 3, lat: 49.2, long: 11.6, was: { lat: 49.1, long: 11.5 } }
  engine.refusals.mockReturnValue([
    { args: JSON.stringify(move), id: 'w1', writes: [JSON.stringify(rename), JSON.stringify(move)] },
  ])
  render(Page)
  const name = (await screen.findByLabelText(/Block name/)) as HTMLInputElement

  expect(name.value).toBe('Ufo links')
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateBlock).toHaveBeenCalled())

  expect(updateBlock.mock.calls[0][0]).toMatchObject({ lat: '49.2', long: '11.6', name: 'Ufo links' })
  expect(updateBlock.mock.calls[0][1]).toEqual({ name: 'Ufo', pin: { estimated: false, lat: 49.1, long: 11.5 } })
  await vi.waitFor(() => expect(engine.dismissRefusal).toHaveBeenCalledWith('w1'))
})

it('leaves the pin picker for the block once a move is kept on the device', async () => {
  vi.mocked(exit).mockClear()
  setBlockLocation.mockResolvedValueOnce({ queued: true })
  render(BlockEditor, { initialStep: 'pin', title: 'Move block' })
  await fireEvent.click(await screen.findByRole('button', { name: 'Done' }))

  await vi.waitFor(() => expect(exit).toHaveBeenCalledWith('/blocks/3'))
})

it('sends one move for two taps on Done while the first waits for its answer', async () => {
  setBlockLocation.mockClear()
  setBlockLocation.mockReturnValueOnce(new Promise(() => {}))
  render(BlockEditor, { initialStep: 'pin', title: 'Move block' })
  const done = await screen.findByRole('button', { name: 'Done' })
  await fireEvent.click(done)
  await fireEvent.click(done)

  expect(setBlockLocation).toHaveBeenCalledTimes(1)
})
