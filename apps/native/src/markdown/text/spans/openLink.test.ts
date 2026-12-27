import { expect, it, vi } from 'vitest'

const push = vi.fn()
const openURL = vi.fn(() => Promise.resolve())
vi.mock('expo-router', () => ({ router: { push } }))
vi.mock('react-native', () => ({ Linking: { openURL } }))

const { openLink } = await import('./openLink')

it('opens a route on the tab that shows, where its page is', () => {
  openLink('/routes/12')
  expect(push).toHaveBeenCalledExactlyOnceWith('/explore/routes/12')
})

it('gives another address to the system', () => {
  openLink('https://example.com/topo')
  expect(openURL).toHaveBeenCalledExactlyOnceWith('https://example.com/topo')
})
