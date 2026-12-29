// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { draw } from '../tapped/sheet/hook.harness'
import { useNumber } from './useNumber'

/** A temperature in Fahrenheit, in a form that holds its number. */
function start(first: number) {
  let native = String(first)
  let value: number | undefined = first
  let field!: ReturnType<typeof useNumber>
  const text = { get: () => native, set: (now: string) => void (native = now) }
  const onChange = (now: number | undefined) => void (value = now)
  const render = draw(() => {
    const range = { label: 'Temperature', max: 86, min: 14, name: 'temperature', step: 5 }
    field = useNumber({ ...range, onChange, value }, text)
  })
  return {
    enter: () => act(() => field.onFocusChange(true)),
    leave: () => act(() => field.onFocusChange(false)),
    text: () => native,
    type: (typed: string) => {
      native = typed
      act(() => field.onTextChange(typed))
      render()
    },
    value: () => value,
  }
}

describe('useNumber', () => {
  beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))
  afterEach(() => vi.unstubAllGlobals())

  it('leaves the typing alone, and corrects it once the field is left', () => {
    const { enter, leave, text, type, value } = start(54)
    enter()
    type('5')
    expect(text()).toBe('5')
    expect(value()).toBe(14)
    leave()
    expect(text()).toBe('14')
  })

  it('keeps a number outside the range that was there before', () => {
    const { enter, leave, text, value } = start(113)
    enter()
    leave()
    expect(text()).toBe('113')
    expect(value()).toBe(113)
  })
})
