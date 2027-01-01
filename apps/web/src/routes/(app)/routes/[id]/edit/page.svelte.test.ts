import '$lib/components/forms/core/screen.fixture'
import { at } from '$lib/components/forms/core/page.fixture.svelte'
import { settle } from '$lib/components/forms/core/screen.fixture'
import { formError } from '$lib/components/forms/validation/schemas'
import type { RouteDetail } from '$lib/entities/guidebook/route/model/dto'
import { refusal } from '$lib/sync/write/writeResult'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

// A shallow write lands in `page.state`, as Kit's replaceState does.
const syncSearchParams = vi.hoisted(() =>
  vi.fn((_: unknown, state?: App.PageState) => (at.state = { ...at.state, ...state })),
)
const updateRoute = vi.hoisted(() => vi.fn((..._: unknown[]): Promise<unknown> => Promise.resolve()))
const stored = vi.hoisted(() => ({
  blockFk: 3,
  firstAscents: [] as RouteDetail['firstAscents'],
  gradeFk: null as null | number,
  id: 4,
  name: 'Karma',
  pending: false,
  tags: [] as string[],
}))
/** Usernames of the members the device holds, by id. */
const users = vi.hoisted(() => ({ 4: 'ada' }) as Record<number, string>)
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
    get state() {
      return at.state
    },
    get url() {
      return new URL(`http://localhost/routes/4/edit${engine.restore == null ? '' : `?restore=${engine.restore}`}`)
    },
  },
}))
vi.mock('$lib/entities/guidebook/route/model/resources.svelte', () => ({
  routeDetail: () => ({
    get data() {
      return {
        blockFk: stored.blockFk,
        description: '',
        firstAscents: stored.firstAscents,
        firstAscentYear: null,
        id: stored.id,
        pending: stored.pending,
        rawGradeFk: stored.gradeFk,
        rawName: stored.name,
        rawRating: null,
        tags: stored.tags,
        uuid: 'c0000000-0000-4000-8000-000000000004',
      } as unknown as RouteDetail
    },
    phase: { kind: 'answered' },
  }),
}))
vi.mock('$lib/entities/guidebook/block/model/resources.svelte', () => ({
  blockDetail: () => ({ data: { id: 3 }, phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/guidebook/route/form/RouteFormFields.svelte', async () => ({
  default: (await import('$lib/entities/guidebook/route/form/RouteFormFields.fixture.svelte')).default,
}))
vi.mock('@grnyte/shared/entities/guidebook/route/permissions', () => ({ canEditRoute: () => true }))
vi.mock('$lib/entities/membership/user/model/resources.svelte', () => ({
  userById: (id: () => number) => ({
    get data() {
      return users[id()] == null ? undefined : { id: id(), username: users[id()] }
    },
    phase: { kind: 'answered' },
  }),
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/entities/guidebook/route/write/writes', () => ({ updateRoute }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/ui/connectivity/engine', () => ({
  awaitsServer: engine.awaitsServer,
  dismissRefusal: engine.dismissRefusal,
  refusals: engine.refusals,
  refusalsAnswered: () => true,
}))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/ui/navigation/navigation.svelte', async (original) => ({
  ...(await original<object>()),
  exit: vi.fn(),
  syncSearchParams,
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ regions: [], user: { id: 7 }, userRegions: [] }),
}))

beforeEach(() => {
  at.state = {}
})

it('keeps the typed name over a conflict, and the second save replaces the other member’s name', async () => {
  render(Page)
  const name = (await screen.findByLabelText(/Route name/)) as HTMLInputElement
  await fireEvent.input(name, { target: { value: 'Karma direct' } })
  // Another member renamed it meanwhile; the server refuses over the name.
  stored.name = 'Karma Plaisir'
  updateRoute.mockImplementationOnce(() =>
    Promise.reject(refusal(formError('queued_fieldChanged'), 'name', [{ at: null, by: null, field: 'name' }])),
  )
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText('1 field changed while you were editing. Choose which version to keep.')).toBeTruthy()
  expect(screen.queryByText(/Someone else changed it before you/)).toBeNull()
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

  const [values, was] = await saved()
  expect(values).toMatchObject({ gradeFk: '12', name: 'Karma Plaisir', tags: ['crimpy', 'pumpy'] })
  expect(was).toEqual({ gradeFk: '10' })
  expect(engine.dismissRefusal).toHaveBeenCalledWith('w1')
  expect(syncSearchParams).toHaveBeenCalledWith({ restore: undefined }, { restore: null })
})

it('drops a `restore` naming no kept refusal when the form opens', async () => {
  engine.restore = 'gone'
  engine.refusals.mockReturnValue([])
  syncSearchParams.mockClear()
  render(Page)
  await screen.findByLabelText(/Route name/)

  expect(syncSearchParams).toHaveBeenCalledWith({ restore: undefined }, { restore: null })
  engine.restore = null
})

it('restores the kept refusal in place of a stale `restore`, and names it in the URL', async () => {
  engine.restore = 'gone'
  const refused = { blockId: '3', gradeFk: '12', id: '4', name: 'Karma', tags: [], was: { gradeFk: '' } }
  engine.refusals.mockReturnValue([
    {
      args: JSON.stringify(refused),
      id: 'w3',
      subject: { page: 'routes:4', what: 'edit' },
      writes: [JSON.stringify(refused)],
    },
  ])
  syncSearchParams.mockClear()
  updateRoute.mockClear()
  render(Page)
  await screen.findByLabelText(/Route name/)

  expect(syncSearchParams).toHaveBeenCalledWith({ restore: 'w3' }, { restore: 'w3' })
  const [values] = await saved()
  expect(values).toMatchObject({ gradeFk: '12' })
  engine.restore = null
  engine.refusals.mockReturnValue([])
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

/** Saves over a name another member changed meanwhile; the refusal names `by` as its author. */
async function conflictOn(by: null | number, pending = false) {
  stored.name = 'Karma'
  stored.pending = false
  engine.restore = null
  engine.refusals.mockReturnValue([])
  updateRoute.mockClear()
  render(Page)
  const name = (await screen.findByLabelText(/Route name/)) as HTMLInputElement
  await fireEvent.input(name, { target: { value: 'Karma direct' } })
  Object.assign(stored, { name: 'Karma Plaisir', pending })
  const conflicts = [{ at: new Date().toISOString(), by, field: 'name' }]
  updateRoute.mockImplementationOnce(() => Promise.reject(refusal(formError('queued_fieldChanged'), 'name', conflicts)))
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByRole('radio', { name: 'Mine' })
  return name
}

const secondSave = async () => {
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateRoute).toHaveBeenCalledTimes(2))
  return updateRoute.mock.calls[1] as [Record<string, unknown>, Record<string, unknown>]
}

it('shows who changed a conflicting name, and Theirs shows theirs and leaves it unwritten', async () => {
  const name = await conflictOn(4)
  expect(screen.getByText('ada changed this while you were editing')).toBeTruthy()
  expect(screen.getByRole('radio', { name: 'Mine' })).toHaveProperty('checked', true)

  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  expect(name.value).toBe('Karma Plaisir')
  await fireEvent.click(screen.getByRole('radio', { name: 'Mine' }))
  expect(name.value).toBe('Karma direct')
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))

  const [values, was] = await secondSave()
  expect(values).toMatchObject({ name: 'Karma Plaisir' })
  expect(was).toEqual({})
})

it('takes typing after Theirs as Mine, written over theirs', async () => {
  const name = await conflictOn(4)
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  await fireEvent.input(name, { target: { value: 'Karma Plaisir direct' } })
  expect(screen.getByRole('radio', { name: 'Mine' })).toHaveProperty('checked', true)

  const [values, was] = await secondSave()
  expect(values).toMatchObject({ name: 'Karma Plaisir direct' })
  expect(was).toEqual({ name: 'Karma Plaisir' })
})

it('shows Theirs once the name is typed back to theirs, and Mine restores the last own name', async () => {
  const name = await conflictOn(4)
  await fireEvent.input(name, { target: { value: 'Karma directX' } })
  await fireEvent.input(name, { target: { value: 'Karma Plaisir' } })
  await settle()
  expect(screen.getByRole('radio', { name: 'ada' })).toHaveProperty('checked', true)

  await fireEvent.click(screen.getByRole('radio', { name: 'Mine' }))
  expect(name.value).toBe('Karma directX')
})

it.each([
  ['a deleted account', null, 'Someone else changed this while you were editing', 'Theirs'],
  ['a member the device does not hold', 99, 'Someone else changed this while you were editing', 'Theirs'],
  ['the caller', 7, 'You changed this while you were editing', 'Theirs'],
  ['another member', 4, 'ada changed this while you were editing', 'ada'],
])('names %s, on the switch too', async (_, by, sentence, theirs) => {
  await conflictOn(by)
  expect(screen.getByText(sentence)).toBeTruthy()
  expect(screen.getByRole('radio', { name: theirs })).toBeTruthy()
})

it('offers Theirs only once the device holds their copy', async () => {
  await conflictOn(4, true)
  expect(screen.getByRole('radio', { name: 'ada' })).toHaveProperty('disabled', true)
  stored.pending = false
})

it('keeps a restored conflict beside one the next save is refused over', async () => {
  Object.assign(stored, { gradeFk: 10, name: 'Karma Plaisir', pending: false, tags: [] })
  const refused = { blockId: '3', gradeFk: '12', id: '4', name: 'Karma direct', tags: [], was: { name: 'Karma' } }
  engine.restore = 'w1'
  engine.refusals.mockReturnValue([
    { args: JSON.stringify(refused), conflicts: [{ at: null, by: 4, field: 'name' }], id: 'w1', writes: [] },
  ])
  updateRoute.mockImplementationOnce(() =>
    Promise.reject(refusal(formError('queued_fieldChanged'), 'gradeFk', [{ at: null, by: 4, field: 'gradeFk' }])),
  )
  render(Page)
  expect(await screen.findByText(/^1 field changed/)).toBeTruthy()

  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText(/^2 fields changed/)).toBeTruthy()
  engine.restore = null
})

it('restores a refused edit with its conflicts, and Theirs on the name sends only the grade', async () => {
  Object.assign(stored, { gradeFk: 10, name: 'Karma Plaisir', pending: false, tags: [] })
  const refused = {
    blockId: '3',
    gradeFk: '12',
    id: '4',
    name: 'Karma direct',
    tags: [],
    was: { gradeFk: '', name: 'Karma' },
  }
  const conflicts = [
    { at: null, by: 4, field: 'gradeFk' },
    { at: null, by: 4, field: 'name' },
  ]
  engine.restore = 'w1'
  engine.refusals.mockReturnValue([
    { args: JSON.stringify(refused), conflicts, id: 'w1', writes: [JSON.stringify(refused)] },
  ])
  updateRoute.mockClear()
  render(Page)
  await screen.findByDisplayValue('Karma direct')

  expect(
    screen.getByText('2 fields changed while you were offline. Choose which version to keep for each.'),
  ).toBeTruthy()
  expect(screen.getByText('ada changed this while you were offline')).toBeTruthy()
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  const [values, was] = await saved()
  expect(values).toMatchObject({ gradeFk: '12', name: 'Karma Plaisir' })
  expect(was).toEqual({ gradeFk: '10' })
  engine.restore = null
})

/** Saves, then answers the first update's values and `was`. */
async function saved() {
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateRoute).toHaveBeenCalled())
  return updateRoute.mock.calls[0] as [Record<string, unknown>, unknown]
}

it('saves a route made offline on a block made offline, naming the route by its uuid', async () => {
  Object.assign(stored, { blockFk: -9, id: -6 })
  engine.refusals.mockReturnValue([])
  updateRoute.mockClear()
  render(Page)
  await screen.findByLabelText(/Route name/)
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateRoute).toHaveBeenCalled())

  expect(updateRoute.mock.calls[0][0]).toMatchObject({ id: 'c0000000-0000-4000-8000-000000000004' })
  Object.assign(stored, { blockFk: 3, id: 4 })
})

/** Opens and saves a refused edit that changed `changed` over `was`, on a row without the server's copy that shows `shown`. */
async function savedWhilePending(changed: object, was: object, shown: Partial<typeof stored>) {
  Object.assign(stored, { firstAscents: [], gradeFk: null, name: 'Karma', tags: [], ...shown, pending: true })
  const refused = JSON.stringify({ blockId: '3', id: '4', ...changed, was })
  engine.restore = 'w1'
  engine.refusals.mockReturnValue([{ args: refused, id: 'w1', writes: [refused] }])
  updateRoute.mockClear()
  render(Page)
  await screen.findByLabelText(/Route name/)
  const sent = await saved()
  Object.assign(stored, { firstAscents: [], pending: false, tags: [] })
  engine.restore = null
  engine.refusals.mockReturnValue([])
  return sent
}

it('sends a refused grade the device still shows, and leaves a newer value of another field alone', async () => {
  const [values, was] = await savedWhilePending(
    { gradeFk: '12', name: 'Karma' },
    { gradeFk: '10' },
    { gradeFk: 12, name: 'Karma Plaisir' },
  )

  expect(values).toMatchObject({ gradeFk: '12', name: 'Karma Plaisir' })
  expect(was).toEqual({ gradeFk: '10' })
})

it('replaces a newer grade the device shows, not the one before the refused edit', async () => {
  const [, was] = await savedWhilePending({ gradeFk: '12' }, { gradeFk: '10' }, { gradeFk: 14 })

  expect(was).toEqual({ gradeFk: '14' })
})

it('sends the refused tags and climbers the device still shows, and keeps a tag added since', async () => {
  const [ada, bea] = [
    { name: 'Ada', userFk: '' },
    { name: 'Bea', userFk: '' },
  ]
  const [values, was] = await savedWhilePending(
    { firstAscensionists: [bea], tags: ['crimpy'] },
    { firstAscensionists: [ada], tags: [] },
    { firstAscents: [{ name: 'Bea', userFk: undefined }], tags: ['crimpy', 'pumpy'] },
  )

  expect(values).toMatchObject({ firstAscensionists: [bea], tags: ['crimpy', 'pumpy'] })
  expect(was).toEqual({ firstAscensionists: [ada], tags: ['pumpy'] })
})
