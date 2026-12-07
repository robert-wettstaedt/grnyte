import '$lib/forms/screen.fixture'
import type { RouteDetail } from '$lib/entities/route/dto'
import { formError } from '$lib/forms/schemas'
import { refusal } from '$lib/zero/writeResult'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const updateRoute = vi.hoisted(() => vi.fn((..._: unknown[]): Promise<unknown> => Promise.resolve()))
const stored = vi.hoisted(() => ({
  gradeFk: null as null | number,
  name: 'Karma',
  pending: false,
  tags: [] as string[],
}))
const engine = vi.hoisted(() => ({
  awaitsServer: vi.fn(() => false),
  dismissRefusal: vi.fn(),
  refusals: vi.fn((): unknown[] => []),
  restore: null as null | string,
}))

vi.mock('$app/state', () => ({
  page: {
    data: {},
    params: { id: '4' },
    get url() {
      return new URL(`http://localhost/routes/4/edit${engine.restore == null ? '' : `?restore=${engine.restore}`}`)
    },
  },
}))
vi.mock('$lib/entities/route/resources.svelte', () => ({
  routeDetail: () => ({
    get data() {
      return {
        blockFk: 3,
        description: '',
        firstAscents: [],
        firstAscentYear: null,
        id: 4,
        pending: stored.pending,
        rawGradeFk: stored.gradeFk,
        rawName: stored.name,
        rawRating: null,
        tags: stored.tags,
      } as unknown as RouteDetail
    },
    phase: { kind: 'answered' },
  }),
}))
vi.mock('$lib/entities/block/resources.svelte', () => ({
  blockDetail: () => ({ data: { id: 3 }, phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/route/RouteFormFields.svelte', async () => ({
  default: (await import('$lib/entities/route/RouteFormFields.fixture.svelte')).default,
}))
vi.mock('$lib/entities/route/permissions', () => ({ canEditRoute: () => true }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/entities/route/writes', () => ({ updateRoute }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/state/engine', () => ({
  awaitsServer: engine.awaitsServer,
  dismissRefusal: engine.dismissRefusal,
  refusals: engine.refusals,
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/state/navigation.svelte', async (original) => ({ ...(await original<object>()), exit: vi.fn() }))
vi.mock('$lib/state/global.svelte', () => ({
  getGlobalState: () => ({ regions: [], user: { id: 7 }, userRegions: [] }),
}))

it('keeps the typed name over a conflict, and the second save replaces the other member’s name', async () => {
  render(Page)
  const name = (await screen.findByLabelText(/Route name/)) as HTMLInputElement
  await fireEvent.input(name, { target: { value: 'Karma direct' } })
  // Another member renamed it meanwhile; the server refuses over the name.
  stored.name = 'Karma Plaisir'
  updateRoute.mockImplementationOnce(() =>
    Promise.reject(refusal(formError('routes_fieldChanged', { value: 'Karma Plaisir' }), 'name')),
  )
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText(/Karma Plaisir/)).toBeTruthy()
  expect(name.value).toBe('Karma direct')

  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateRoute).toHaveBeenCalledTimes(2))

  expect(updateRoute.mock.calls[0][1]).toEqual({ name: 'Karma' })
  expect(updateRoute.mock.calls[1][1]).toEqual({ name: 'Karma Plaisir' })
})

it('restores a refused grade-only edit over the device row: the other member’s name and tags stay', async () => {
  // Since the edit was refused, another member renamed the route and a tag arrived.
  Object.assign(stored, { gradeFk: 10, name: 'Karma Plaisir', tags: ['crimpy', 'pumpy'] })
  const refused = { blockId: '3', gradeFk: '12', id: '4', name: 'Karma', tags: ['crimpy'], was: { gradeFk: '' } }
  engine.restore = 'w1'
  engine.refusals.mockReturnValue([{ args: JSON.stringify(refused), id: 'w1', writes: [JSON.stringify(refused)] }])
  updateRoute.mockClear()
  render(Page)
  await screen.findByDisplayValue('Karma Plaisir')

  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateRoute).toHaveBeenCalled())

  const [values, was] = updateRoute.mock.calls[0] as [Record<string, unknown>, unknown]
  expect(values).toMatchObject({ gradeFk: '12', name: 'Karma Plaisir', tags: ['crimpy', 'pumpy'] })
  expect(was).toEqual({ gradeFk: '10' })
  expect(engine.dismissRefusal).toHaveBeenCalledWith('w1')
})

it('waits on a pending route whose edits have left the device, and edits one with an edit still queued', async () => {
  stored.pending = true
  engine.awaitsServer.mockReturnValueOnce(true)
  const waiting = render(Page)

  expect(await screen.findByText('Waiting for the server')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', true)
  waiting.unmount()

  render(Page)
  expect(await screen.findByLabelText(/Route name/)).toBeTruthy()
  stored.pending = false
})
