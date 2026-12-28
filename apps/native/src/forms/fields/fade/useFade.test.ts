// @vitest-environment jsdom
import { act, createElement, useLayoutEffect } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useFade } from './useFade'

let shown: ReturnType<typeof useFade>
let show: (text: string, version?: string) => void
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  function Text({ text, version }: { text: string; version?: string }) {
    const now = useFade(text, version)
    useLayoutEffect(() => void (shown = now))
    return null
  }
  const root = createRoot(document.createElement('div'))
  show = (text, version) => act(() => root.render(createElement(Text, { text, version })))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('keeps the last version until it is out of sight', () => {
  show('mine', '0')
  show('theirs', '1')
  expect(shown).toEqual({ duration: 150, hidden: true, text: 'mine' })
  wait(149)
  expect(shown.text).toBe('mine')
  wait(1)
  expect(shown).toEqual({ duration: 200, hidden: false, text: 'theirs' })
})

it('shows what is typed at once, and a version that comes with its text', () => {
  show('mine')
  show('mine too')
  expect(shown).toMatchObject({ hidden: false, text: 'mine too' })
  show('mine too', '0')
  expect(shown).toMatchObject({ hidden: false, text: 'mine too' })
})

it('fades out what was typed last', () => {
  show('mine', '0')
  show('mine too', '0')
  show('theirs', '1')
  expect(shown).toMatchObject({ hidden: true, text: 'mine too' })
})

it('ends on the last version chosen', () => {
  show('mine', '0')
  show('theirs', '1')
  wait(100)
  show('mine', '2')
  wait(100)
  expect(shown).toMatchObject({ hidden: true, text: 'mine' })
  wait(50)
  expect(shown).toMatchObject({ hidden: false, text: 'mine' })
})
