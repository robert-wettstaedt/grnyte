import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import type { RouteAscent } from '../model/dto'
import { deleteAscent } from '../write/writes'
import AscentRow from './AscentRow.svelte'

vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ grades: [], gradingScale: 'FB', user: { id: 1 }, userRegions: [] }),
}))
vi.mock('../write/writes', () => ({ deleteAscent: vi.fn() }))
vi.mock('$lib/entities/membership/user/model/resources.svelte', () => ({
  usersByIds: () => ({ data: [{ id: 4, username: 'ada' }], phase: { kind: 'answered' } }),
}))
const refusals = vi.hoisted(() => vi.fn((): unknown[] => []))
vi.mock('$lib/ui/connectivity/engine', () => ({ discardRefusal: vi.fn(), refusals }))

const ascent: RouteAscent = {
  authorName: 'chalky',
  createdAt: undefined,
  createdBy: 1,
  dateTime: Date.UTC(2026, 9, 1),
  files: [],
  gradeFk: 12,
  humidity: undefined,
  id: 9,
  notes: '',
  pending: false,
  rating: 3,
  regionFk: 1,
  temperature: undefined,
  type: 'redpoint',
  uuid: '7d1f6b2e-0c9a-4a52-9b3e-1f2a3b4c5d6e',
}

it('offers Edit on an uploaded ascent with an edit waiting to upload', async () => {
  render(AscentRow, { ascent: { ...ascent, pending: true }, expanded: true, routeName: 'Karma' })

  expect(screen.getByRole('link', { name: 'Edit' }).getAttribute('href')).toBe('/ascents/9/edit')
})

it('offers Edit and delete on an ascent logged offline and not uploaded, and no page of its own', async () => {
  render(AscentRow, { ascent: { ...ascent, id: -5, pending: true }, expanded: true, routeName: 'Karma' })

  expect(screen.getByRole('link', { name: 'Edit' }).getAttribute('href')).toBe('/ascents/-5/edit')
  expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy()
  expect(screen.getByText('Waiting to upload.')).toBeTruthy()
  expect(screen.getByText('Not uploaded yet')).toBeTruthy()
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).not.toContain('/ascents/-5')
})

it("shows a refused edit's review line under its row, naming the editor, with Review opening the restore form", () => {
  refusals.mockReturnValue([
    {
      args: '{}',
      conflicts: [{ at: null, by: 4, field: 'gradeFk' }],
      href: '/ascents/9/edit',
      id: 'w1',
      subject: { kind: 'ascent', name: 'Karma', page: 'ascents:9', what: 'edit' },
    },
  ])
  const { container } = render(AscentRow, { ascent, routeName: 'Karma' })

  expect(container.querySelector('p .block')?.textContent).toBe('ada changed this while you were offline')
  expect(screen.getByRole('link', { name: 'Review' }).getAttribute('href')).toBe('/ascents/9/edit?restore=w1')
})

it("shows no review line for another ascent's refused edit", () => {
  refusals.mockReturnValue([
    {
      args: '{}',
      conflicts: [],
      href: '/ascents/8/edit',
      id: 'w1',
      subject: { kind: 'ascent', name: 'Karma', page: 'ascents:8', what: 'edit' },
    },
  ])
  render(AscentRow, { ascent, routeName: 'Karma' })

  expect(screen.queryByRole('link', { name: 'Review' })).toBeNull()
})

const deleteThrough = async () => {
  await fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
  await fireEvent.click(await screen.findByRole('button', { name: 'Delete ascent' }))
}

it('deletes an uploaded ascent by its serial, after the confirmation', async () => {
  vi.mocked(deleteAscent).mockClear()
  render(AscentRow, { ascent, expanded: true, routeName: 'Karma' })

  await deleteThrough()

  await vi.waitFor(() => expect(deleteAscent).toHaveBeenCalledWith(9))
})

it('deletes an ascent logged offline and not uploaded by its device uuid, after the confirmation', async () => {
  vi.mocked(deleteAscent).mockClear()
  render(AscentRow, { ascent: { ...ascent, id: -5, pending: true }, expanded: true, routeName: 'Karma' })

  await deleteThrough()

  await vi.waitFor(() => expect(deleteAscent).toHaveBeenCalledWith(ascent.uuid))
})
