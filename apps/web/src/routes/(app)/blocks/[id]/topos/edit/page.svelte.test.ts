import '$lib/components/forms/core/screen.fixture'
import { settle } from '$lib/components/forms/core/screen.fixture'
import { formError } from '$lib/components/forms/validation/schemas'
import { refusal } from '$lib/sync/write/writeResult'
import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const saveTopoLines = vi.hoisted(() => vi.fn(async (..._: unknown[]): Promise<unknown> => ({})))
const dismissRefusal = vi.hoisted(() => vi.fn())
const dropRestoreParam = vi.hoisted(() => vi.fn())
const notifyError = vi.hoisted(() => vi.fn())
const offerUndo = vi.hoisted(() => vi.fn())
const deleteRoute = vi.hoisted(() => vi.fn(async (..._: unknown[]) => ({ data: undefined })))
const url = vi.hoisted(() => ({ search: '?restore=w1' }))

const view = (id: number, ...lines: [routeId: number, path: string][]) => ({
  createdBy: 7,
  id,
  imageHeight: 100,
  imagePath: 'topo.jpg',
  imageWidth: 100,
  lines: lines.map(([routeId, path]) => ({
    gradeFk: null,
    id: routeId,
    path,
    points: convertPathToPoints(path),
    routeId,
    topType: 'top',
  })),
  pending: false,
})

/** What the device holds: topos, and the refusals kept for this block. */
const device = $state({ refusals: [] as object[], topos: [view(9, [1, 'M0.1,0.9 L0.1,0.1 Z'])] })

vi.mock('$app/state', () => ({
  page: {
    params: { id: '3' },
    get url() {
      return new URL(`http://localhost/blocks/3/topos/edit${url.search}`)
    },
  },
}))
// Every guard a render registers (the page's and its modals'), run in turn on a leave.
const guards = vi.hoisted(() => [] as ((navigation: object) => void)[])
vi.mock('$app/navigation', () => ({ beforeNavigate: (guard: (navigation: object) => void) => guards.push(guard) }))
vi.mock('$lib/entities/guidebook/block/model/resources.svelte', () => ({
  blockDetail: () => ({
    data: { geolocation: null, id: 3, name: 'Ufo', pending: false, regionFk: 1 },
    phase: { kind: 'answered' },
  }),
  blockRouteList: () => ({
    data: [
      { gradeFk: null, id: 1, name: 'Arete', uuid: '5a1e7c3b-2d4f-4e6a-8b9c-0d1e2f3a4b5c' },
      { gradeFk: null, id: 2, name: 'Crack' },
      { gradeFk: null, id: -5, name: 'Roof', uuid: '0d6f1c4e-8a7b-4c2d-9e1f-3a5b7c9d1e2f' },
    ],
    phase: { kind: 'answered' },
  }),
}))
vi.mock('$lib/entities/guidebook/topo/model/resources.svelte', () => ({
  blockTopoList: () => ({
    get data() {
      return device.topos
    },
    phase: { empty: false, kind: 'answered' },
  }),
}))
vi.mock('$lib/entities/logbook/ascent/model/resources.svelte', () => ({ userAscentStatus: () => new Map() }))
vi.mock('@grnyte/shared/entities/guidebook/topo/permissions', () => ({ canEditTopo: () => true }))
vi.mock('$lib/entities/guidebook/topo/write/writes', () => ({ saveTopoLines }))
vi.mock('$lib/entities/guidebook/route/write/writes', () => ({ deleteRoute, restoreRoute: vi.fn() }))
vi.mock('@grnyte/shared/entities/guidebook/route/permissions', async (actual) => ({
  ...(await actual<object>()),
  canDeleteRoute: () => true,
}))
vi.mock('$lib/entities/guidebook/block/write/writes', () => ({}))
vi.mock('$lib/entities/guidebook/file/write/files.remote', () => ({}))
vi.mock('$lib/entities/membership/user/model/resources.svelte', () => ({
  userById: () => ({ data: { id: 4, username: 'ada' }, phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/guidebook/topo/editor/TopoEditorStage.svelte', () => ({ default: () => {} }))
vi.mock('./TopoPhotoStrip.svelte', () => ({ default: () => {} }))
vi.mock('./TopoEditRouteModal.svelte', () => ({ default: () => {} }))
vi.mock('$lib/components/forms/seed/gate/editSession.svelte', () => ({
  dropRestoreParam,
  keptRefusal: () => () => null,
  restoreParam: () => () => new URLSearchParams(url.search).get('restore'),
}))
vi.mock('$lib/ui/connectivity/engine', () => ({
  awaitsServer: () => false,
  dismissRefusal,
  refusals: () => device.refusals,
}))
vi.mock('$lib/ui/context/toast/toast', async (actual) => ({ ...(await actual<object>()), notifyError, offerUndo }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ grades: [], gradingScale: 'FB', user: { id: 7 }, userRegions: [] }),
}))

// The page's own `fly` runs at a fixed duration: finish each animation at once.
Element.prototype.animate = function () {
  const animation = { cancel() {}, onfinish: null as (() => void) | null }
  setTimeout(() => animation.onfinish?.())
  return animation
} as never

const lineConflict = [{ at: null, by: 4, field: 'lines', line: 1 }]
/** A refused offline save that redrew route 1 on topo 9, which ada redrew meanwhile. */
const restored = {
  args: JSON.stringify({
    changes: [
      {
        line: { path: 'M0.5,0.9 L0.5,0.1 Z', topType: 'top' },
        routeFk: 1,
        was: { path: 'M0.1,0.9 L0.1,0.1 Z', topType: 'top' },
      },
    ],
    topoId: 9,
  }),
  conflicts: lineConflict,
  id: 'w1',
}

beforeEach(() => {
  guards.length = 0
  saveTopoLines.mockReset()
  saveTopoLines.mockResolvedValue({})
  dismissRefusal.mockClear()
  dropRestoreParam.mockClear()
  notifyError.mockClear()
  url.search = '?restore=w1'
  device.refusals = []
  device.topos = [view(9, [1, 'M0.1,0.9 L0.1,0.1 Z'])]
})

const strip = () => screen.queryByText('1 line changed while you were offline. Tap it to choose which to keep.')
const saveButton = () => screen.queryByRole('button', { name: 'Save' })

/** Leaves the editor for the block page, saying yes to the unsaved-changes confirm. */
function leave() {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  for (const guard of guards) guard({ cancel() {}, to: { url: new URL('http://localhost/blocks/3') } })
}

/** The restore laid with route 1 selected, and Theirs pressed on its only conflicting line. */
async function pickTheirsOnRestore() {
  url.search = '?restore=w1&route=1'
  device.refusals = [restored]
  render(Page)
  await settle()
  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  await settle()
}

async function save() {
  await fireEvent.click(saveButton()!)
  await settle()
}

/** Route 1 redrawn on an open editor, its save refused over ada's line. */
async function saveRefusedOverLine() {
  url.search = '?route=1'
  render(Page)
  await settle()
  await fireEvent.click(screen.getByRole('button', { name: 'Top out' }))
  saveTopoLines.mockRejectedValueOnce(refusal(formError('queued_fieldChanged'), 'lines', lineConflict))
  await save()
}

/** The restore laid with route 1 selected, then taken back by Undo. */
async function undoRestore() {
  url.search = '?restore=w1&route=1'
  device.refusals = [restored]
  render(Page)
  await settle()
  await fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  await settle()
}

it('says how many lines changed meanwhile on a restore before any is selected', async () => {
  device.refusals = [restored]
  render(Page)
  await settle()

  expect(strip()).toBeTruthy()
})

it('drops a restore discarded from the notice, and lays it again on Undo', async () => {
  device.refusals = [restored]
  render(Page)
  await settle()
  expect(saveButton()).toBeTruthy()

  device.refusals = []
  await settle()
  expect(saveButton()).toBeNull()
  expect(strip()).toBeNull()
  expect(dismissRefusal).not.toHaveBeenCalled()

  device.refusals = [restored]
  await settle()
  expect(saveButton()).toBeTruthy()
  expect(strip()).toBeTruthy()
})

it('drops the refusal with a restore discarded in the pill, so the next open does not lay it again', async () => {
  device.refusals = [restored]
  render(Page)
  await settle()

  await fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
  await settle()

  expect(saveButton()).toBeNull()
  expect(dismissRefusal).toHaveBeenCalledWith('w1')
  expect(dropRestoreParam).toHaveBeenCalledOnce()
})

it('keeps the restored refusal when another photo saves and the restored one is refused', async () => {
  url.search = '?restore=w1&route=2'
  device.topos = [view(9, [1, 'M0.1,0.9 L0.1,0.1 Z']), view(10, [2, 'M0.3,0.9 L0.3,0.1 Z'])]
  render(Page)
  await settle()
  await fireEvent.click(screen.getByRole('button', { name: 'Top out' }))
  device.refusals = [restored]
  await settle()
  saveTopoLines.mockImplementation(async (args) => {
    if ((args as { topoId: number }).topoId === 9)
      throw refusal(formError('queued_fieldChanged'), 'lines', lineConflict)
    return {}
  })

  await save()

  expect(saveTopoLines).toHaveBeenCalledTimes(2)
  expect(dismissRefusal).not.toHaveBeenCalled()
})

it('settles a restore on its photo saving, taking `restore` off the URL', async () => {
  url.search = '?restore=w1&route=1'
  device.refusals = [restored]
  render(Page)
  await settle()
  await fireEvent.click(screen.getByRole('button', { name: 'Top out' }))

  await save()

  expect(dismissRefusal).toHaveBeenCalledWith('w1')
  expect(dropRestoreParam).toHaveBeenCalledOnce()
})

it('takes a line redrawn after Theirs as Mine', async () => {
  url.search = '?restore=w1&route=1'
  device.refusals = [restored]
  render(Page)
  await settle()
  const theirs = screen.getByRole('radio', { name: 'ada' })
  await fireEvent.click(theirs)
  expect(theirs).toHaveProperty('checked', true)

  await fireEvent.click(screen.getByRole('button', { name: 'Top out' }))
  await settle()

  expect(screen.getByRole('radio', { name: 'Mine' })).toHaveProperty('checked', true)
})

it('settles a restore once Theirs on every conflicting line leaves nothing to save', async () => {
  await pickTheirsOnRestore()

  expect(saveButton()).toBeNull()
  await fireEvent.click(screen.getByRole('button', { name: 'Done' }))
  await settle()
  expect(dismissRefusal).not.toHaveBeenCalled()

  leave()
  expect(dismissRefusal).toHaveBeenCalledWith('w1')
})

it('keeps the refusal when Mine is pressed again after Theirs, before leaving', async () => {
  await pickTheirsOnRestore()
  await fireEvent.click(screen.getByRole('radio', { name: 'Mine' }))
  await settle()
  leave()

  expect(dismissRefusal).not.toHaveBeenCalled()
})

it('shows Theirs after an Undo takes the restore back, keeping the refusal and Mine', async () => {
  await undoRestore()
  expect(screen.getByRole('radio', { name: 'ada' })).toHaveProperty('checked', true)
  expect(dismissRefusal).not.toHaveBeenCalled()

  await fireEvent.click(screen.getByRole('radio', { name: 'Mine' }))
  await settle()
  expect(saveButton()).toBeTruthy()
})

it('settles when Theirs, already shown after an Undo, is pressed', async () => {
  await undoRestore()

  await fireEvent.click(screen.getByRole('radio', { name: 'ada' }))
  await settle()
  leave()

  expect(dismissRefusal).toHaveBeenCalledWith('w1')
})

it('shows a line conflict on the line, not as a toast, and still toasts any other failure', async () => {
  await saveRefusedOverLine()
  expect(screen.getByRole('radio', { name: 'ada' })).toBeTruthy()
  expect(notifyError).not.toHaveBeenCalled()

  saveTopoLines.mockRejectedValueOnce(new Error('offline'))
  await save()
  expect(notifyError).toHaveBeenCalledOnce()
})

it('holds Theirs while the photo is pending', async () => {
  url.search = '?restore=w1&route=1'
  device.refusals = [restored]
  device.topos = [{ ...view(9, [1, 'M0.1,0.9 L0.1,0.1 Z']), pending: true }]
  render(Page)
  await settle()

  expect(screen.getByRole('radio', { name: 'ada' })).toHaveProperty('disabled', true)
})

it('resaves a refused photo over the device lines once it is not pending, keeping a line drawn meanwhile', async () => {
  await saveRefusedOverLine()
  // ada drew route 2 meanwhile; the device holds it before the server confirms it.
  const drawnMeanwhile = view(9, [1, 'M0.1,0.9 L0.1,0.1 Z'], [2, 'M0.6,0.9 L0.6,0.1 Z'])
  device.topos = [{ ...drawnMeanwhile, pending: true }]
  saveTopoLines.mockRejectedValueOnce(refusal(formError('queued_fieldChanged'), 'lines', lineConflict))
  await save()
  device.topos = [drawnMeanwhile]
  await settle()

  await save()

  const [first, held, rebased] = saveTopoLines.mock.calls.map(
    ([args]) => args as { changes: { routeFk: number; was: unknown }[] },
  )
  expect(held.changes).toEqual(first.changes)
  expect(rebased.changes.map((change) => change.routeFk)).toEqual([1])
  // Route 2, drawn meanwhile and not touched here, is not named, so the resave replaces nothing of it.
  expect(rebased.changes[0].was).toEqual({ path: 'M0.1,0.9 L0.1,0.1 Z', topType: 'top' })
})

it('deletes a route made on this device by its uuid, so the queued create is dropped', async () => {
  url.search = '?route=-5'
  render(Page)
  await settle()
  await fireEvent.click(screen.getByRole('button', { name: 'Delete route everywhere' }))
  await settle()

  expect(deleteRoute).toHaveBeenCalledWith(
    expect.objectContaining({ id: -5, uuid: '0d6f1c4e-8a7b-4c2d-9e1f-3a5b7c9d1e2f' }),
  )
})

it("offers a queued delete's Undo from its answer, not the soft fallback", async () => {
  const fallback = { mode: 'soft', routeId: '0d6f1c4e-8a7b-4c2d-9e1f-3a5b7c9d1e2f' }
  deleteRoute.mockResolvedValueOnce({ data: fallback, queued: true, writeId: 'w1' } as never)
  url.search = '?route=-5'
  render(Page)
  await settle()
  await fireEvent.click(screen.getByRole('button', { name: 'Delete route everywhere' }))
  await settle()

  expect(offerUndo).toHaveBeenCalledWith(fallback, 'w1', expect.anything())
})

it('lays a kept save that names its routes by uuid on the device line, not beside it', async () => {
  const args = JSON.parse(restored.args) as { changes: { routeFk: number | string }[] }
  args.changes[0].routeFk = '5a1e7c3b-2d4f-4e6a-8b9c-0d1e2f3a4b5c'
  device.refusals = [{ ...restored, args: JSON.stringify(args) }]
  render(Page)
  await settle()

  await save()

  const [[saved]] = saveTopoLines.mock.calls as [[{ changes: { line: null | { path: string }; routeFk: number }[] }]]
  expect(saved.changes.map((change) => [change.routeFk, change.line?.path])).toEqual([[1, 'M0.5,0.9 L0.5,0.1 Z']])
})

it('brings a deleted route’s line back on Undo, and the next save leaves it alone', async () => {
  url.search = '?route=1'
  const both = [view(9, [1, 'M0.1,0.9 L0.1,0.1 Z'], [2, 'M0.3,0.9 L0.3,0.1 Z'])]
  device.topos = both
  deleteRoute.mockResolvedValueOnce({ data: { mode: 'soft', routeId: 1 } } as never)
  offerUndo.mockClear()
  render(Page)
  await settle()
  await fireEvent.click(screen.getByRole('button', { name: 'Top out' }))
  await fireEvent.click(screen.getByRole('button', { name: 'Delete route everywhere' }))
  device.topos = [view(9, [2, 'M0.3,0.9 L0.3,0.1 Z'])]
  await settle()
  expect(saveButton()).toBeNull()

  device.topos = both
  await offerUndo.mock.calls[0][2].onUndo({ mode: 'soft', routeId: 1 })
  await settle()
  await save()

  const [[saved]] = saveTopoLines.mock.calls as [[{ changes: { line: unknown; routeFk: number }[] }]]
  expect(saved.changes).toEqual([expect.objectContaining({ line: expect.anything(), routeFk: 1 })])
})
