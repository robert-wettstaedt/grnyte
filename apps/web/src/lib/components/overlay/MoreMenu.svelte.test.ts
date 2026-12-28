import './Modal/sheetTestEnv'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeAll, beforeEach, expect, it, vi } from 'vitest'
import MoreMenuFixture from './MoreMenu.fixture.svelte'

vi.mock('$app/navigation', () => ({ beforeNavigate: () => {} }))

// Modal loads both on demand; loaded here, that never eats into a test's own wait.
beforeAll(() => Promise.all([import('./Modal/Modal.desktop.svelte'), import('./Modal/Modal.mobile.svelte')]), 30_000)

// jsdom has no layout and focuses what is hidden; a browser refuses, as a closed menu needs here.
beforeEach(() => {
  const focus = HTMLElement.prototype.focus
  vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (this: HTMLElement, options) {
    if (this.closest('[hidden]') == null) focus.call(this, options)
  })
  // Nor does anything have a size there, which leaves a focus trap with nothing it may focus.
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function (this: Element) {
    return (this.closest('[hidden]') == null ? [{}] : []) as never
  })
  return () => vi.restoreAllMocks()
})

const useScreen = (desktop: boolean) =>
  vi.spyOn(window, 'matchMedia').mockReturnValue({
    addEventListener() {},
    matches: desktop,
    removeEventListener() {},
  } as never)

/** Press `name`, which focuses nothing, as in Safari: focus is where the menu or dialog it opens puts it. */
const press = async (name: string) => {
  const button = await screen.findByRole('button', { name })
  await fireEvent.click(button)
  return button
}
const focusIn = (name: string) =>
  vi.waitFor(() =>
    expect(document.activeElement?.closest('[role="dialog"]')).toBe(
      screen.getByRole('button', { name }).closest('[role="dialog"]'),
    ),
  )

it.each([
  ['the desktop panel', true, true],
  ['the desktop popover', true, false],
  ['the phone sheet', false, true],
])('returns focus to More after Cancel in a confirm step opened from %s', async (_, desktop, panel) => {
  useScreen(desktop)
  render(MoreMenuFixture, { panel })
  const more = await press('More')
  await vi.waitFor(() => expect(document.activeElement?.closest('[role="dialog"]')).not.toBeNull())

  await press('Delete area')
  await focusIn('Cancel')
  await press('Cancel')

  await vi.waitFor(() => expect(document.activeElement).toBe(more))
})

it('returns focus to the row after Cancel over a panel that stays open and takes focus itself', async () => {
  useScreen(true)
  render(MoreMenuFixture, { panel: true })
  await press('More')
  await vi.waitFor(() => expect(document.activeElement?.closest('[role="dialog"]')).not.toBeNull())

  await press('Details')
  const row = await press('Remove photo')
  await focusIn('Cancel')
  await press('Cancel')

  await vi.waitFor(() => expect(document.activeElement).toBe(row))
})

it('tells the button whether its menu is open', async () => {
  useScreen(false)
  render(MoreMenuFixture, { panel: true })
  const more = await screen.findByRole('button', { name: 'More' })
  expect(more.getAttribute('aria-expanded')).toBe('false')

  await fireEvent.click(more)

  expect(more.getAttribute('aria-expanded')).toBe('true')
})
