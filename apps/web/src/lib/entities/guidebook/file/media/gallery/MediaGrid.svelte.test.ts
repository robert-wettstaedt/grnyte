import { render, screen } from '@testing-library/svelte'
import { beforeAll, beforeEach, expect, it, vi } from 'vitest'
import MediaGrid from './MediaGrid.svelte'

// jsdom has no matchMedia, and svelte's devicePixelRatio reads it on import.
vi.hoisted(() => {
  window.matchMedia = (() => ({
    addEventListener() {},
    matches: false,
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia
})
vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
vi.mock('../viewer/MediaLightbox.svelte', () => ({ default: () => {} }))
// The drop zone's Modal loads this lazily: finish it before the synchronous tests end.
beforeAll(() => import('$lib/components/overlay/Modal/Modal.mobile.svelte'), 30_000)
const connection = vi.hoisted(() => ({ online: true }))
vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline: () => connection.online }))
vi.mock('$lib/entities/guidebook/file/upload/upload-manager.svelte', () => ({
  dropPending: vi.fn(),
  pendingUploads: [],
  removePending: vi.fn(),
  retryPending: vi.fn(),
}))

const props = { canEdit: true, items: [], target: { id: 9, type: 'ascent' as const } }

beforeEach(() => {
  connection.online = true
})

it('offers adding media online', () => {
  const { container } = render(MediaGrid, { props })

  expect(container.querySelector<HTMLInputElement>('input[type=file]')?.disabled).toBe(false)
  expect(screen.queryByText('Photos and videos need a connection.')).toBeNull()
})

it('turns adding off offline and says why', () => {
  connection.online = false
  const { container } = render(MediaGrid, { props })

  expect(container.querySelector<HTMLInputElement>('input[type=file]')?.disabled).toBe(true)
  expect(screen.getByText('Photos and videos need a connection.')).toBeTruthy()
})
