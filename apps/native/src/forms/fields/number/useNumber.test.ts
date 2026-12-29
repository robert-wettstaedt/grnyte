// @vitest-environment jsdom
import { act, createElement } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNumber } from './useNumber'

vi.mock('../check/useCheck', () => ({ useCheck: () => ({ onFocusChange: () => true }) }))

/** A temperature in Fahrenheit, in a form that holds its number. */
function start(first: number) {
  let native = String(first)
  let value: number | undefined = first
  let version = 'mine'
  let field!: ReturnType<typeof useNumber>
  const text = { get: () => native, set: (now: string) => void (native = now) }
  const onChange = (now: number | undefined) => void (value = now)
  function Field() {
    const range = { label: 'Temperature', max: 86, min: 14, name: 'temperature', step: 5 }
    field = useNumber({ ...range, onChange, value, version }, text)
    return null
  }
  const root = createRoot(document.createElement('div'))
  const render = () => act(() => root.render(createElement(Field, { key: 'field' })))
  render()
  return {
    leave: () => act(() => field.onFocusChange(false)),
    pick: (now: string, number: number) => {
      version = now
      value = number
      render()
    },
    text: () => native,
    type: (typed: string) => {
      native = typed
      act(() => field.onTextChange(typed))
      render()
    },
    value: () => value,
  }
}

describe('useNumber with versions', () => {
  beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))
  afterEach(() => vi.unstubAllGlobals())

  it('writes the number of another version once, and leaves the typing alone after it', () => {
    const { pick, text, type, value } = start(54)
    pick('theirs', 40)
    expect(text()).toBe('40')
    type('5')
    expect(text()).toBe('5')
    expect(value()).toBe(14)
    type('50')
    expect(value()).toBe(50)
  })

  it('keeps a number outside the range that another version brings', () => {
    const { leave, pick, text, value } = start(54)
    pick('theirs', 113)
    leave()
    expect(text()).toBe('113')
    expect(value()).toBe(113)
  })
})
