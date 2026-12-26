import { expect, it, vi } from 'vitest'

vi.mock('expo-router', () => ({ router: { push: vi.fn() } }))

const { onTab, showSegments } = await import('./onTab')

it('puts a page on Explore at a cold start, then on the tab that shows', () => {
  expect(onTab('/routes/12/ascents')).toBe('/explore/routes/12/ascents')
  showSegments(['(tabs)', 'feed', '[id]'])
  expect(onTab('/routes/12/ascents')).toBe('/feed/routes/12/ascents')
})

it('keeps the tab below a screen over the tabs, and ignores what is no tab', () => {
  showSegments(['(tabs)', 'profile'])
  showSegments(['media', '[id]'])
  showSegments(['(tabs)', 'nowhere'])
  showSegments([])
  expect(onTab('/ascents/3')).toBe('/profile/ascents/3')
})
