// @vitest-environment jsdom
import { act, createElement, useLayoutEffect } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { PageFieldProps } from './page'
import { usePageField } from './usePageField'

const empty = vi.hoisted(() => ({ last: false }))
vi.mock('../check/useCheck', () => ({
  useCheck: (props: { empty: boolean }) => {
    empty.last = props.empty
    return { failed: false, note: undefined }
  },
}))

let shown: ReturnType<typeof usePageField>
let show: (
  props: Partial<Omit<PageFieldProps, 'value' | 'waiting'>> & { value?: string; waiting?: true },
  fades?: boolean,
) => void

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  function Row({ fades, ...props }: PageFieldProps & { fades?: boolean }) {
    const now = usePageField(props, fades)
    useLayoutEffect(() => void (shown = now))
    return null
  }
  const root = createRoot(document.createElement('div'))
  const always = { label: 'Notes', name: 'notes', onOpen: () => undefined, optional: true, value: '' }
  show = (props, fades) => act(() => root.render(createElement(Row, { ...always, ...props, fades } as PageFieldProps)))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('names an empty version, and keeps its room beside the other one', () => {
  show({ conflicting: true, other: '', value: 'Sit start', version: '0' })
  expect(shown).toMatchObject({ room: 'None', text: 'Sit start' })
  show({ conflicting: true, other: 'Sit start', version: '1' })
  act(() => vi.advanceTimersByTime(150))
  expect(shown).toMatchObject({ hidden: false, room: 'Sit start', text: 'None' })
  expect(empty.last).toBe(true)
})

it('names it at once where nothing fades', () => {
  show({ conflicting: true, other: '', value: 'Sit start', version: '0' }, false)
  show({ conflicting: true, other: 'Sit start', version: '1' }, false)
  expect(shown).toMatchObject({ hidden: false, text: 'None' })
})

it('says nothing of an empty text that is not in conflict, or that has to be there', () => {
  show({ version: '0' })
  expect(shown).toMatchObject({ room: undefined, text: '' })
  show({ conflicting: true, optional: false, version: '0' })
  expect(shown.text).toBe('')
})

it('says nothing while it waits for its text, and then shows it at once', () => {
  show({ conflicting: true, value: undefined, version: '0', waiting: true })
  expect(shown).toMatchObject({ hidden: false, text: '' })
  show({ conflicting: true, value: 'Sit start', version: '1' })
  expect(shown).toMatchObject({ hidden: false, text: 'Sit start' })
})
