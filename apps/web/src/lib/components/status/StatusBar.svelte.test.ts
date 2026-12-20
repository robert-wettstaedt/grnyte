import { promptInstall } from '$lib/ui/state/pwa/install.svelte'
import { fireEvent, render } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import StatusBar from './StatusBar.svelte'

const tab = { canPrompt: true, count: 2, installed: false }
const keep = /Open grnyte again within a week/

it('starts collapsed with no Install, expands on a tap, and Install in the panel leaves it open', async () => {
  const screen = render(StatusBar, { holdMs: 0, online: false, queued: tab })
  const toggle = screen.getByRole('button', { name: /You’re offline\. 2 changes saved\./ })

  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByText(keep)).toBeNull()
  expect(screen.queryByRole('button', { name: 'Install' })).toBeNull()

  await fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByText(keep)).toBeInTheDocument()

  await fireEvent.click(screen.getByRole('button', { name: 'Install' }))
  expect(promptInstall).toHaveBeenCalledOnce()
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
})

it('collapses again when the bar says something else', async () => {
  const screen = render(StatusBar, { connectionState: { name: 'connecting' }, holdMs: 0, online: false, queued: tab })
  await fireEvent.click(screen.getByRole('button', { expanded: false }))
  expect(screen.getByRole('button', { expanded: true })).toBeInTheDocument()

  await screen.rerender({ connectionState: { name: 'connecting' }, holdMs: 0, online: true, queued: tab })
  await new Promise((resolve) => setTimeout(resolve))
  expect(screen.getByRole('button', { name: /Reconnecting/ })).toHaveAttribute('aria-expanded', 'false')
})

it('comes back collapsed after the bar was hidden, even with the same detail', async () => {
  const screen = render(StatusBar, { holdMs: 0, online: false, queued: tab })
  await fireEvent.click(screen.getByRole('button', { expanded: false }))

  await screen.rerender({ connectionState: { name: 'connected' }, holdMs: 0, online: true, queued: tab })
  expect(screen.queryByRole('button')).toBeNull()

  await screen.rerender({ connectionState: { name: 'connected' }, holdMs: 0, online: false, queued: tab })
  expect(screen.getByRole('button', { name: /You’re offline/ })).toHaveAttribute('aria-expanded', 'false')
})

// jsdom has no matchMedia.
vi.mock('$lib/ui/state/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
vi.mock('$lib/ui/state/pwa/install.svelte', async (load) => ({
  ...(await load<object>()),
  promptInstall: vi.fn(async () => {}),
}))
