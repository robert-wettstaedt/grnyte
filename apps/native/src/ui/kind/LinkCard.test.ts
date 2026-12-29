// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { CardLink } from './CardRow'
import { LinkCard } from './LinkCard'

const Plain = vi.hoisted(
  () =>
    ({ children }: { children?: ReactNode }) =>
      children,
)
vi.mock('react-native', () => ({ StyleSheet: {}, View: Plain }))
vi.mock('react-native-reanimated', () => ({ default: { View: Plain }, LayoutAnimationConfig: Plain }))
vi.mock('../group', () => ({ groupRow: () => undefined, SEPARATOR: undefined }))
vi.mock('../motion/useLayoutMotion', () => ({ useLayoutMotion: () => ({}) }))
vi.mock('./CardRow', () => ({ CardRow: () => null }))
vi.mock('./rowGround', () => ({ useRowGround: () => undefined }))

const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

/** Draws a card with each of these numbers of rows, one after the other. */
function draw(...counts: number[]) {
  const root = createRoot(document.createElement('div'))
  for (const length of counts) {
    const links = Array.from({ length }, (_, id): CardLink => {
      return { key: `route-${id}`, kind: 'route', name: `Route ${id}`, onPress: () => undefined }
    })
    act(() => root.render(createElement(LinkCard, { links })))
  }
  act(() => root.unmount())
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('__DEV__', true)
  warned.mockClear()
})
afterEach(() => void vi.unstubAllGlobals())

it('warns in development about more than 20 rows, once while they stay that many', () => {
  draw(21, 21)
  expect(warned.mock.calls).toEqual([[expect.stringMatching(/21 rows.*FlashList/)]])
})

it('is silent up to 20 rows', () => {
  draw(1, 20)
  expect(warned).not.toHaveBeenCalled()
})

it('is silent in a release build', () => {
  vi.stubGlobal('__DEV__', false)
  draw(21)
  expect(warned).not.toHaveBeenCalled()
})
