import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
import type { RouteDetail } from '$lib/entities/guidebook/route/model/dto'
import { refusal } from '$lib/sync/write/writeResult'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import TopoEditRouteForm from './TopoEditRouteForm.svelte'

vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline: () => true }))
vi.mock('$lib/ui/context/toast/toast', () => ({
  FAILURE_TOAST_MS: 0,
  provideQueuedUndo: () => {},
  toaster: { create: vi.fn() },
}))
vi.mock('$lib/entities/guidebook/route/form/RouteFormFields.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/route/form/editSeed', async (original) => ({
  ...(await original<object>()),
  routeEditSeed: () => ({ blockId: '3', description: '', name: 'Karma', tags: [] }),
}))
const updateRoute = vi.hoisted(() => vi.fn((..._: unknown[]): Promise<unknown> => Promise.reject(new Error('unset'))))
vi.mock('$lib/entities/guidebook/route/write/writes', () => ({ updateRoute }))

/** Submits the form over an empty route, as the modal's Save does. */
async function submit(onSaved = vi.fn()) {
  const { container } = render(TopoEditRouteForm, { block: {} as BlockDetail, onSaved, route: {} as RouteDetail })
  await fireEvent.submit(container.querySelector('form')!)
  return onSaved
}

it('scrolls a refusal into view and stays open', async () => {
  updateRoute.mockImplementation(() => Promise.reject(refusal()))
  const scroll = vi.fn()
  Element.prototype.scrollIntoView = scroll
  const onSaved = await submit()
  await vi.waitFor(() => expect(scroll).toHaveBeenCalled())

  expect(scroll.mock.contexts[0]).toBe(screen.getByRole('alert'))
  expect(onSaved).not.toHaveBeenCalled()
})

it('sends an empty `was` for an unchanged route, which writes nothing', async () => {
  updateRoute.mockImplementation(() => Promise.resolve())
  const onSaved = await submit()
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())

  expect(updateRoute.mock.calls[0][1]).toEqual({})
})
