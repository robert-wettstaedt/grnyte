import { beforeEach, describe, expect, it, vi } from 'vitest'

const moveRoutes = vi.fn()
vi.mock('$lib/entities/guidebook/route/write/writes', () => ({ moveRoutes }))
vi.mock('$lib/entities/guidebook/block/write/writes', () => ({ moveBlocks: vi.fn() }))
vi.mock('$lib/entities/guidebook/area/write/writes', () => ({ moveAreas: vi.fn() }))
vi.mock('@grnyte/shared/entities/device/offBlockLines', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  moveTopoLines: async () => '1-abc',
}))
vi.mock('$lib/sync/powersync/db/db.svelte', () => ({ getPowerSync: () => ({}) }))
const names = { gone: false, ids: ['u7'], orders: [], to: 'u2', was: { u7: 'u1' } }
vi.mock('@grnyte/shared/entities/device/deviceMoves', () => ({ moveNames: async () => names }))

const { toaster } = await import('$lib/ui/context/toast/toast')
const { moveWithUndo } = await import('./moves')
const { offBlockLinesFingerprint } = await import('@grnyte/shared/entities/device/offBlockLines')

describe('moveWithUndo for routes', () => {
  const create = vi.spyOn(toaster, 'create').mockReturnValue('')
  beforeEach(() => create.mockClear())

  const moved = (linesRemoved: number) =>
    moveRoutes.mockResolvedValue({ data: { linesRemoved, previous: [{ blockId: 1, id: 7 }] } })

  it('offers Undo when no topo line was removed', async () => {
    moved(0)
    await moveWithUndo('routes', [7], 2, 'South')
    expect(create).toHaveBeenCalledOnce()
    expect(create.mock.calls[0][0].action).toBeDefined()
  })

  it('names the routes by uuid with the block each was on, and the lines it removes by fingerprint', async () => {
    moved(0)
    await moveWithUndo('routes', [7], 2, 'South')
    expect(moveRoutes).toHaveBeenLastCalledWith({
      blockId: 'u2',
      routeIds: ['u7'],
      topoLines: '1-abc',
      was: { u7: 'u1' },
    })
  })

  // Undo would put the route back without the lines the move deleted.
  it('confirms without Undo once a topo line was removed', async () => {
    moved(1)
    await moveWithUndo('routes', [7], 2, 'South')
    expect(create).toHaveBeenCalledOnce()
    expect(create.mock.calls[0][0].action).toBeUndefined()
  })

  it('confirms without Undo when the old block is deleted, which nothing could move back into', async () => {
    moved(0)
    names.gone = true
    await moveWithUndo('routes', [7], 2, 'South')
    names.gone = false
    expect(create.mock.calls[0][0].action).toBeUndefined()
  })

  it('offers Undo for a move queued on the device, which moves it back as the device showed it', async () => {
    moveRoutes.mockResolvedValueOnce({ queued: true, writeId: 'w1' }).mockResolvedValue({ queued: true, writeId: 'w2' })
    await moveWithUndo('routes', [7], 2, 'South')

    await create.mock.calls[0][0].action!.onClick()

    expect(moveRoutes).toHaveBeenLastCalledWith({
      blockId: 'u1',
      routeIds: ['u7'],
      topoLines: offBlockLinesFingerprint([]),
      undoes: 'w1',
      was: { u7: 'u2' },
    })
  })
})
