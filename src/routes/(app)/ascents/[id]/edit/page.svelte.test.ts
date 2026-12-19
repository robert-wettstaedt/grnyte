import '$lib/forms/screen.fixture'
import type { AscentDetail } from '$lib/entities/ascent/dto'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const updateAscent = vi.hoisted(() => vi.fn((..._: unknown[]): Promise<unknown> => Promise.resolve()))
const stored = vi.hoisted(() => ({ gradeFk: 10 as number | undefined, rating: 1 as number | undefined }))
// fallow-ignore-next-line code-duplication -- vi.hoisted is per file: each form test declares its own
const engine = vi.hoisted(() => ({
  refusals: vi.fn((): unknown[] => []),
  restore: null as null | string,
}))

vi.mock('$app/state', () => ({
  page: {
    data: {},
    params: { id: '5' },
    get url() {
      return new URL(`http://localhost/ascents/5/edit${engine.restore == null ? '' : `?restore=${engine.restore}`}`)
    },
  },
}))
vi.mock('$lib/entities/ascent/resources.svelte', () => ({
  ascentDetail: () => ({
    get data() {
      return {
        createdBy: 7,
        dateTime: Date.UTC(2026, 9, 1),
        files: [],
        gradeFk: stored.gradeFk,
        humidity: undefined,
        id: 5,
        notes: '',
        pending: false,
        rating: stored.rating,
        regionFk: 2,
        routeFk: 4,
        temperature: 12,
        type: 'flash',
      } satisfies AscentDetail
    },
    phase: { kind: 'answered' },
  }),
  routeAscentList: () => ({ data: [], phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/route/resources.svelte', () => ({
  routeDetail: () => ({ data: { blockFk: 3, id: 4, name: 'Karma', regionFk: 2 }, phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/block/resources.svelte', () => ({
  blockDetail: () => ({ data: { areas: [], id: 3, name: 'Boulder 23', regionFk: 2 }, phase: { kind: 'answered' } }),
}))
const permission = vi.hoisted(() => ({ edit: true }))
vi.mock('$lib/entities/ascent/permissions', () => ({ canEditAscent: () => permission.edit }))
vi.mock('$lib/entities/ascent/writes', () => ({ updateAscent }))
vi.mock('$lib/entities/user/resources.svelte', () => ({
  userById: (id: () => number) => ({
    get data() {
      return id() === 4 ? { id: 4, username: 'ada' } : undefined
    },
    phase: { kind: 'answered' },
  }),
}))
// Zero-backed or editor-heavy, and none of them holds a value under test.
vi.mock('$lib/components/Breadcrumb/Breadcrumb.svelte', () => ({ CRUMB_LINK: '', default: () => {} }))
vi.mock('$lib/components/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('$lib/components/Media/MediaGrid.svelte', () => ({ default: () => {} }))
vi.mock('$lib/components/MediaDropZone/MediaDropZone.svelte', () => ({ default: () => {} }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/state/engine', () => ({
  awaitsServer: () => false,
  dismissRefusal: vi.fn(),
  // fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
  refusals: engine.refusals,
  refusalsAnswered: () => true,
}))
vi.mock('$lib/state/navigation.svelte', async (original) => ({
  ...(await original<object>()),
  exit: vi.fn(),
  syncSearchParams: vi.fn(),
}))
vi.mock('$lib/state/global.svelte', () => ({
  getGlobalState: () => ({ grades: [], gradingScale: 'FB', regions: [], user: { id: 7 }, userRegions: [] }),
}))

beforeEach(() => {
  Object.assign(stored, { gradeFk: 10, rating: 1 })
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
