import '$lib/components/forms/core/screen.fixture'
import type { AscentDetail } from '$lib/entities/logbook/ascent/model/dto'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const updateAscent = vi.hoisted(() => vi.fn((..._: unknown[]): Promise<unknown> => Promise.resolve()))
const stored = vi.hoisted(() => ({
  gradeFk: 10 as number | undefined,
  id: 5,
  pending: false,
  rating: 1 as number | undefined,
  uuid: '0b0e4f4e-5c1a-4d8e-9a51-2f7d3c9e1a10',
}))
// fallow-ignore-next-line code-duplication -- vi.hoisted is per file: each form test declares its own
const engine = vi.hoisted(() => ({
  refusals: vi.fn((): unknown[] => []),
  restore: null as null | string,
}))

const route = vi.hoisted(() => ({ id: '5', read: undefined as (() => number) | undefined }))
vi.mock('$app/state', () => ({
  page: {
    data: {},
    params: route,
    get url() {
      return new URL(`http://localhost/ascents/5/edit${engine.restore == null ? '' : `?restore=${engine.restore}`}`)
    },
  },
}))
vi.mock('$lib/entities/logbook/ascent/model/resources.svelte', () => ({
  ascentDetail: (nid: () => number) => ({
    get data() {
      route.read = nid
      return {
        createdBy: 7,
        dateTime: Date.UTC(2026, 9, 1),
        files: [],
        gradeFk: stored.gradeFk,
        humidity: undefined,
        id: stored.id,
        notes: '',
        pending: stored.pending,
        rating: stored.rating,
        regionFk: 2,
        routeFk: 4,
        temperature: 12,
        type: 'flash',
        uuid: stored.uuid,
      } satisfies AscentDetail
    },
    phase: { kind: 'answered' },
  }),
  routeAscentList: () => ({ data: [], phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/guidebook/route/model/resources.svelte', () => ({
  routeDetail: () => ({ data: { blockFk: 3, id: 4, name: 'Karma', regionFk: 2 }, phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/guidebook/block/model/resources.svelte', () => ({
  blockDetail: () => ({ data: { areas: [], id: 3, name: 'Boulder 23', regionFk: 2 }, phase: { kind: 'answered' } }),
}))
const permission = vi.hoisted(() => ({ edit: true }))
vi.mock('@grnyte/shared/entities/logbook/ascent/permissions', () => ({ canEditAscent: () => permission.edit }))
vi.mock('$lib/entities/logbook/ascent/write/writes', () => ({ updateAscent }))
vi.mock('$lib/entities/membership/user/model/resources.svelte', () => ({
  userById: (id: () => number) => ({
    get data() {
      return id() === 4 ? { id: 4, username: 'ada' } : undefined
    },
    phase: { kind: 'answered' },
  }),
}))
// Zero-backed or editor-heavy, and none of them holds a value under test.
vi.mock('$lib/components/shell/page/Breadcrumb.svelte', () => ({ CRUMB_LINK: '', default: () => {} }))
vi.mock('$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
const grid = vi.hoisted(() => ({ waiting: undefined as boolean | undefined }))
vi.mock('$lib/entities/guidebook/file/media/gallery/MediaGrid.svelte', () => ({
  default: (_: unknown, props: { waiting?: boolean }) => {
    grid.waiting = props.waiting
  },
}))
vi.mock('$lib/entities/guidebook/file/upload/dropzone/MediaDropZone.svelte', () => ({ default: () => {} }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/ui/connectivity/engine', () => ({
  awaitsServer: () => false,
  dismissRefusal: vi.fn(),
  // fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
  refusals: engine.refusals,
  refusalsAnswered: () => true,
}))
vi.mock('$lib/ui/navigation/navigation.svelte', async (original) => ({
  ...(await original<object>()),
  exit: vi.fn(),
  redirectTo: vi.fn(),
  syncSearchParams: vi.fn(),
}))
vi.mock('$lib/sync/powersync/live/resource.svelte', () => ({
  psResource: () => ({ data: { id: stored.uuid, nid: -9 }, phase: { kind: 'answered' } }),
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ grades: [], gradingScale: 'FB', regions: [], user: { id: 7 }, userRegions: [] }),
}))

beforeEach(() => {
  Object.assign(stored, { gradeFk: 10, id: 5, pending: false, rating: 1 })
  route.id = '5'
  grid.waiting = undefined
  permission.edit = true
  engine.restore = null
  engine.refusals.mockReturnValue([])
  updateAscent.mockClear()
})

/** Opens the form on refusal `w1` of an edit that changed `changed` over `was`, conflicting on `field`. */
async function restore(changed: Record<string, string>, was: Record<string, string>, field: string) {
  const refused = { dateTime: '2026-10-01', id: '5', routeId: '4', type: 'flash', ...changed, was }
  engine.restore = 'w1'
  engine.refusals.mockReturnValue([
    {
      args: JSON.stringify(refused),
      conflicts: [{ at: null, by: 4, field }],
      id: 'w1',
      // fallow-ignore-next-line code-duplication -- each form test opens its own refused edit
      writes: [JSON.stringify(refused)],
    },
  ])
  render(Page)
  await screen.findByRole('radio', { name: 'ada' })
}

async function saved() {
  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await vi.waitFor(() => expect(updateAscent).toHaveBeenCalled())
  return updateAscent.mock.lastCall as [Record<string, unknown>, Record<string, unknown>]
}

it('says the ascent is not theirs to a member who may not change it', async () => {
  permission.edit = false
  render(Page)

  expect(
    await screen.findByText('Only the person who logged this ascent, or a region admin, can change it.'),
  ).toBeTruthy()
  permission.edit = true
})

it('sends `was` with only the rating when only the rating changed', async () => {
  render(Page)
  await fireEvent.click(await screen.findByRole('radio', { name: 'Very good' }))

  const [values, was] = await saved()
  expect(values).toMatchObject({ gradeFk: '10', id: '5', rating: '2', routeId: '4', temperature: '12' })
  expect(was).toEqual({ rating: '1' })
})

it('names an ascent not uploaded yet by its device uuid', async () => {
  stored.id = -9
  render(Page)
  await fireEvent.click(await screen.findByRole('radio', { name: 'Very good' }))

  const [values] = await saved()
  expect(values).toMatchObject({ id: stored.uuid, rating: '2' })
})

it.each([
  ['its device nid', '-9'],
  ['its device uuid', '0b0e4f4e-5c1a-4d8e-9a51-2f7d3c9e1a10'],
])('reads an ascent not uploaded yet named by %s', async (_, id) => {
  route.id = id
  stored.id = -9
  render(Page)
  await screen.findByRole('radio', { name: 'Very good' })

  expect(route.read?.()).toBe(-9)
})

it.each([
  ['not uploaded yet', -9, true],
  ['uploaded', 5, false],
])('lets an ascent %s take photos once uploaded', async (_, id, waiting) => {
  stored.id = id
  render(Page)
  await screen.findByRole('radio', { name: 'Very good' })

  expect(grid.waiting ?? false).toBe(waiting)
  expect(screen.queryByText(/Uploads run in the background/) == null).toBe(waiting)
})

it('restores a refused grade over the device ascent, and saving it replaces the device grade', async () => {
  await restore({ gradeFk: '12' }, { gradeFk: '' }, 'gradeFk')
  expect(screen.getByText('ada changed this while you were offline')).toBeTruthy()

  const [values, was] = await saved()
  expect(values).toMatchObject({ gradeFk: '12', rating: '1' })
  expect(was).toEqual({ gradeFk: '10' })
})

it('sends nothing for a grade left on Theirs', async () => {
  await restore({ gradeFk: '12' }, { gradeFk: '' }, 'gradeFk')
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))

  const [values, was] = await saved()
  expect(values).toMatchObject({ gradeFk: '10' })
  expect(was).toEqual({})
})

it('takes a star picked after Theirs as Mine', async () => {
  await restore({ rating: '3' }, { rating: '' }, 'rating')
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  expect(screen.getByRole('radio', { name: 'ada' })).toHaveProperty('checked', true)

  await fireEvent.click(screen.getByRole('radio', { name: 'Very good' }))

  expect(screen.getByRole('radio', { name: 'Mine' })).toHaveProperty('checked', true)
})

it('opens the conditions on a temperature conflict, with its note and switch', async () => {
  // fallow-ignore-next-line code-duplication -- the route form's conditions-free conflict test reads alike over another entity
  await restore({ temperature: '20' }, { temperature: '' }, 'temperature')

  expect(screen.getByText('ada changed this while you were offline')).toBeTruthy()
  // Above the stepper, as on every other field.
  const field = screen.getByRole('spinbutton', { name: /^Temperature/ })
  expect(screen.getByRole('radio', { name: 'ada' }).compareDocumentPosition(field)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  )
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))

  const [values, was] = await saved()
  expect(values).toMatchObject({ temperature: '12' })
  expect(was).toEqual({})
})

it('sends a refused grade the device still shows, with the grade it replaced', async () => {
  Object.assign(stored, { gradeFk: 12, pending: true })
  await restore({ gradeFk: '12' }, { gradeFk: '10' }, 'gradeFk')

  const [values, was] = await saved()
  expect(values).toMatchObject({ gradeFk: '12' })
  expect(was).toEqual({ gradeFk: '10' })
})
