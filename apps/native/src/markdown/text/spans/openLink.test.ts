import { expect, it, vi } from 'vitest'

const openURL = vi.fn(() => Promise.resolve())
vi.mock('react-native', () => ({ Linking: { openURL } }))

const { openLink } = await import('./openLink')

const openers = () => ({ page: vi.fn(), place: vi.fn() })

it("hands a route's page to the opener of pages", () => {
  const to = openers()
  openLink('/routes/12', to)
  expect(to.page).toHaveBeenCalledExactlyOnceWith('/routes/12')
  expect(to.place).not.toHaveBeenCalled()
})

it('hands an area and a block to the opener of places, by their keys', () => {
  const to = openers()
  openLink('/areas/7', to)
  openLink('/blocks/3', to)
  expect(to.place.mock.calls).toEqual([['area-7'], ['block-3']])
  expect(to.page).not.toHaveBeenCalled()
})

it('gives another address to the system', () => {
  const to = openers()
  openLink('https://example.com/topo', to)
  expect(openURL).toHaveBeenCalledExactlyOnceWith('https://example.com/topo')
  expect(to.page).not.toHaveBeenCalled()
})
