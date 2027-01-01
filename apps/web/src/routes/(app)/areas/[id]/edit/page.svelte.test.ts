import '$lib/components/forms/core/screen.fixture'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const updateArea = vi.hoisted(() => vi.fn(async (..._: unknown[]) => {}))
const engine = vi.hoisted(() => ({
  dismissRefusal: vi.fn(),
  refusals: vi.fn((): unknown[] => []),
  restore: null as null | string,
  stored: { name: 'Wolfsschlucht', pending: false, rawName: 'Wolfsschlucht' as null | string },
}))

vi.mock('$app/state', () => ({
  page: {
    data: {},
    params: { id: '5' },
    get url() {
      return new URL(`http://localhost/areas/5/edit${engine.restore == null ? '' : `?restore=${engine.restore}`}`)
    },
  },
}))
vi.mock('$lib/entities/guidebook/area/model/resources.svelte', () => ({
  areaDetail: () => ({
    data: { areas: [], description: 'Sunny slabs.', id: 5, regionFk: 1, ...engine.stored },
    phase: { kind: 'answered' },
  }),
  areaList: () => ({ data: [], phase: { kind: 'answered' } }),
}))
vi.mock('$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('@grnyte/shared/entities/guidebook/area/permissions', () => ({
  canAddArea: () => true,
  canEditArea: () => true,
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/entities/guidebook/area/write/writes', () => ({ updateArea }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/ui/connectivity/engine', () => ({
  awaitsServer: () => false,
  dismissRefusal: engine.dismissRefusal,
  refusals: engine.refusals,
  refusalsAnswered: () => true,
}))
vi.mock('$lib/ui/navigation/navigation.svelte', async (original) => ({
  ...(await original<object>()),
  exit: vi.fn(),
  syncSearchParams: vi.fn(),
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ regions: [], user: { id: 7 }, userRegions: [] }),
}))

beforeEach(() => {
  updateArea.mockClear()
  engine.stored = { name: 'Wolfsschlucht', pending: false, rawName: 'Wolfsschlucht' }
})

const save = async () => {
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateArea).toHaveBeenCalled())
  return updateArea.mock.calls[0][1]
}

const rename = async () => {
  render(Page)
  const name = (await screen.findByLabelText('Area name')) as HTMLInputElement
  await fireEvent.input(name, { target: { value: 'Bärenschlucht' } })
}

it('sends the seeded name as `was` when the name changed, and not the untouched description', async () => {
  await rename()

  expect(await save()).toEqual({ name: 'Wolfsschlucht' })
})

it('sends the stored name of a nameless area as `was`, not its display name', async () => {
  engine.stored = { name: 'Unnamed', pending: false, rawName: '' }
  await rename()

  expect(await save()).toEqual({ name: '' })
})

it('sends an empty `was` for an unchanged form, which writes nothing', async () => {
  render(Page)
  await screen.findByLabelText('Area name')

  expect(await save()).toEqual({})
})

it.each([
  ['over the device row', 'Wolfsschlucht', false],
  ['the device still shows', 'Bärenschlucht', true],
])('restores a refused rename %s and dismisses the notice on save', async (_, shown, pending) => {
  engine.stored = { name: shown, pending, rawName: shown }
  engine.restore = 'w1'
  const args = {
    description: 'Sunny slabs.',
    id: 5,
    name: 'Bärenschlucht',
    regionFk: 1,
    was: { name: 'Wolfsschlucht' },
  }
  engine.refusals.mockReturnValue([{ args: JSON.stringify(args), id: 'w1', writes: [JSON.stringify(args)] }])
  render(Page)
  const name = (await screen.findByLabelText('Area name')) as HTMLInputElement

  expect(name.value).toBe('Bärenschlucht')
  expect(await save()).toEqual({ name: 'Wolfsschlucht' })
  await vi.waitFor(() => expect(engine.dismissRefusal).toHaveBeenCalledWith('w1'))
  engine.restore = null
})

it('saves an area made offline, naming it by its uuid', async () => {
  const uuid = 'a0000000-0000-4000-8000-000000000005'
  engine.stored = {
    id: -5,
    name: 'Wolfsschlucht',
    pending: false,
    rawName: 'Wolfsschlucht',
    uuid,
  } as typeof engine.stored
  await rename()
  await save()

  expect(updateArea.mock.calls[0][0]).toMatchObject({ id: uuid })
})
