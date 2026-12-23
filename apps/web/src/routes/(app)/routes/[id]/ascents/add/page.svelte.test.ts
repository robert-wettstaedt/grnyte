import '$lib/components/forms/core/screen.fixture'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const createAscent = vi.hoisted(() => vi.fn((..._: unknown[]): Promise<unknown> => Promise.resolve({ data: {} })))
const LOGGED = '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d80'
const engine = vi.hoisted(() => ({
  dismissRefusal: vi.fn(),
  kept: [] as unknown[],
  requeueRefusal: vi.fn(async () => {}),
  restore: null as null | string,
}))

vi.mock('$app/state', () => ({
  page: {
    data: {},
    params: { id: '4' },
    get url() {
      return new URL(
        `http://localhost/routes/4/ascents/add${engine.restore == null ? '' : `?restore=${engine.restore}`}`,
      )
    },
  },
}))
vi.mock('$lib/entities/guidebook/block/model/resources.svelte', () => ({
  blockDetail: () => ({ data: { areas: [], id: 3, name: 'Boulder 23', regionFk: 2 }, phase: { kind: 'answered' } }),
}))
vi.mock('$lib/entities/guidebook/route/model/resources.svelte', () => ({
  routeDetail: () => ({
    data: { blockFk: 3, id: 4, name: 'Karma', regionFk: 2, uuid: '0b6f2c3d-7e8a-4b9c-8d1e-2f3a4b5c6d81' },
    phase: { kind: 'answered' },
  }),
}))
vi.mock('@grnyte/shared/entities/logbook/ascent/permissions', () => ({ canLogAscent: () => true }))
vi.mock('$lib/entities/logbook/ascent/write/writes', () => ({ createAscent }))
vi.mock('$lib/components/shell/page/Breadcrumb.svelte', () => ({ CRUMB_LINK: '', default: () => {} }))
vi.mock('$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/file/upload/dropzone/MediaDropZone.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/file/upload/upload-manager.svelte', () => ({ finalizeMediaUploads: vi.fn() }))
vi.mock('$lib/ui/connectivity/engine', () => ({
  awaitsServer: () => false,
  dismissRefusal: engine.dismissRefusal,
  refusals: () => engine.kept,
  refusalsAnswered: () => true,
  requeueRefusal: engine.requeueRefusal,
}))
vi.mock('$lib/ui/navigation/navigation.svelte', async (original) => ({
  ...(await original<object>()),
  exit: vi.fn(),
  syncSearchParams: vi.fn(),
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ grades: [], gradingScale: 'FB', regions: [], user: { id: 7 }, userRegions: [] }),
}))

beforeEach(() => {
  engine.restore = null
  engine.kept = []
  createAscent.mockClear()
  engine.dismissRefusal.mockClear()
  engine.requeueRefusal.mockClear()
})

it('reopens a refused ascent with what it logged, and saving it again sends it under its own id, then what waited', async () => {
  const logged = { dateTime: '2026-10-01', routeId: '4', type: 'redpoint', uuid: LOGGED }
  engine.restore = 'w1'
  engine.kept = [{ args: JSON.stringify(logged), dependents: 1, id: 'w1' }]
  render(Page)
  await screen.findByRole('button', { name: 'Save' })

  await fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  await vi.waitFor(() => expect(createAscent).toHaveBeenCalled())
  expect(createAscent.mock.lastCall?.[0]).toMatchObject({ type: 'redpoint', uuid: LOGGED })
  await vi.waitFor(() => expect(engine.requeueRefusal).toHaveBeenCalledWith('w1'))
  expect(engine.dismissRefusal).not.toHaveBeenCalled()
})
