// @vitest-environment jsdom
import { act, createElement, StrictMode, useState } from 'react'
// @ts-expect-error -- its types are not installed, and only this test needs it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePress } from './usePress'

const done = vi.fn<(text: string) => void>()

/** The page as it was rendered last: what the keys and the press reach while JS is busy. */
function start() {
  let type!: (text: string) => void
  let press!: () => void
  const Bar = ({ onPress }: { onPress: () => void }) => {
    press = usePress(onPress)
    return null
  }
  const Page = () => {
    const [text, setText] = useState('')
    type = setText
    return createElement(Bar, { onPress: () => done(text) })
  }
  const root = createRoot(document.createElement('div'))
  act(() => root.render(createElement(StrictMode, null, createElement(Page))))
  return { press: () => press(), type: (text: string) => type(text) }
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  done.mockClear()
})
afterEach(() => vi.unstubAllGlobals())

it('hands over the keys that came right before the press, without a render in between', () => {
  const { press, type } = start()
  expect(done).not.toHaveBeenCalled()
  act(() => {
    type('Quick')
    type('Quick end')
    press()
  })
  expect(done.mock.calls).toEqual([['Quick end']])
})

it('runs once for each press, and not for a later key', () => {
  const { press, type } = start()
  act(() => press())
  act(() => type('Q'))
  expect(done.mock.calls).toEqual([['']])
  act(() => press())
  expect(done.mock.calls).toEqual([[''], ['Q']])
})
