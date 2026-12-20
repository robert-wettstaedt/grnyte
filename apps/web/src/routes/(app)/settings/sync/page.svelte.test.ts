import '$lib/components/forms/core/screen.fixture'
import type { DeviceSync } from '$lib/ui/connectivity/engine'
import { render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const healthy = { errorCount: 0, lagBytes: 0, reasons: [], status: 'healthy', version: '1.27.2' }
/** The admin-gated health query: refused for a member, answered for an admin. */
const remote = vi.hoisted(() => ({
  current: undefined as object | undefined,
  error: undefined as unknown,
  ready: true,
  refresh: vi.fn(async () => {}),
}))
const device = vi.hoisted(() => ({ sync: undefined as DeviceSync | undefined }))

vi.mock('./syncHealth.remote', () => ({ syncHealth: () => remote }))
vi.mock('$lib/ui/connectivity/engine', () => ({ deviceSync: () => device.sync }))

beforeEach(() => {
  Object.assign(remote, { current: healthy, error: undefined, ready: true })
  device.sync = undefined
})

it("shows this device's sync error beside a service that reports healthy", async () => {
  device.sync = { connected: false, error: 'Received 500 - when getting from /sync/checkpoint-request' }
  render(Page)

  expect(await screen.findByText('Healthy')).toBeTruthy()
  expect(screen.getByText('This device')).toBeTruthy()
  expect(screen.getByText('Not connected')).toBeTruthy()
  expect(screen.getByText('Received 500 - when getting from /sync/checkpoint-request')).toBeTruthy()
})

it('shows no device section in a build without one', async () => {
  render(Page)

  expect(await screen.findByText('Healthy')).toBeTruthy()
  expect(screen.queryByText('This device')).toBeNull()
})

it('shows no device section to someone the health query refused', async () => {
  device.sync = { connected: false, error: 'Received 500 - when getting from /sync/checkpoint-request' }
  Object.assign(remote, { current: undefined, error: { body: { message: 'form_noPermission' }, status: 403 } })
  render(Page)

  // The refusal on screen first, so the absence below is of a rendered page, not a pending one.
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.queryByText('This device')).toBeNull()
})
