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
    becomes: (now: number) => {
      value = now
      render()
    },
    enter: () => act(() => field.onFocusChange(true)),
    leave: () => act(() => field.onFocusChange(false)),
    press: () => {
      act(() => field.steps.onChange(60))
      render()
    },
    text: () => native,
    type: (typed: string) => {
      native = typed
      act(() => field.onTextChange(typed))
      render()
    },
    typeUnrendered: (typed: string) => act(() => field.onTextChange(typed)),
    /** iOS can keep the last key to itself. */
    typeUntold: (typed: string) => void (native = typed),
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

  it('tells of a last key that iOS kept to itself', () => {
    const { enter, leave, typeUntold, value } = start(54)
    enter()
    typeUntold('55')
    leave()
    expect(value()).toBe(55)
  })

  it('tells of such a key also when the one before is not rendered yet', () => {
    const { enter, leave, typeUnrendered, typeUntold, value } = start(54)
    enter()
    typeUnrendered('5')
    typeUntold('55')
    leave()
    expect(value()).toBe(55)
  })

  it.each([
    ['untouched', () => undefined],
    [
      'typed and typed back',
      ({ type }: ReturnType<typeof start>) => {
        type('5')
        type('54')
      },
    ],
    ['changed by minus or plus', ({ press }: ReturnType<typeof start>) => press()],
    ['with a last key that iOS kept to itself', ({ typeUntold }: ReturnType<typeof start>) => typeUntold('55')],
  ])('leaves a number that the form took over meanwhile alone, %s', (_, before) => {
    const form = start(54)
    form.enter()
    before(form)
    form.becomes(70)
    form.leave()
    expect(form.value()).toBe(70)
  })

  it('leaves it alone too when it is one that was typed on the way', () => {
    const form = start(54)
    form.enter()
    form.type('60')
    form.type('54')
    form.becomes(60)
    form.leave()
    expect(form.value()).toBe(60)
  })
})
