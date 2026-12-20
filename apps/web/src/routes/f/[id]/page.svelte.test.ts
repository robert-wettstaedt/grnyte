import { render, screen } from '@testing-library/svelte'
import { beforeAll, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/f/abc') } }))
vi.mock('$lib/entities/guidebook/file/media/viewer/MediaStage.svelte', () => ({ default: () => {} }))
vi.mock('$lib/components/status/Toaster.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/file/write/files.remote', () => ({ deleteFile: vi.fn(), setFileVisibility: vi.fn() }))
// Read at import time, before a plain stub would run.
vi.hoisted(() => {
  window.matchMedia = (() => ({ addEventListener() {}, matches: false, removeEventListener() {} })) as never
})

// Modal preloads this unawaited on import; a teardown mid-load fails the run as an unhandled error.
beforeAll(() => import('$lib/components/overlay/Modal/Modal.mobile.svelte'))

const data = (legalReport: boolean) =>
  ({
    controls: null,
    file: { bunnyStreamFk: null, id: 'abc', path: '/a.jpg', route: undefined },
    grades: [],
    gradingScale: 'FB',
    legalReport,
    user: undefined,
  }) as never

it('offers someone outside the region the legal channel, with this page s address', () => {
  render(Page, { data: data(true) })

  expect(screen.getByRole('link', { name: 'Report' }).getAttribute('href')).toBe(
    '/legal/report?content=http%3A%2F%2Flocalhost%2Ff%2Fabc',
  )
})

it('offers a member no such link', () => {
  render(Page, { data: data(false) })

  expect(screen.queryByRole('link', { name: 'Report' })).toBeNull()
})
