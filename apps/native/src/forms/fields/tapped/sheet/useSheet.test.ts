// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useEntering } from '../../../edit/state/entering'
import { draw } from './hook.harness'
import type { SheetFieldProps } from './sheet'
import { useSheet } from './useSheet'

const dismiss = vi.hoisted(() => vi.fn())
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Keyboard: { dismiss } }))
vi.mock('../../../edit/state/entering', () => ({ useEntering: vi.fn() }))

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  dismiss.mockClear()
})
afterEach(() => vi.unstubAllGlobals())

it('ignores what the control still reports after "Clear", until the sheet is opened again', () => {
  let value: number | undefined = 12
  let sheet!: Pick<ReturnType<typeof useSheet>, 'clear' | 'show'> & { onPick: SheetFieldProps<number>['onChange'] }
  const onChange = (now: number | undefined) => void (value = now)
  const render = draw(() => {
    const texts = { label: 'Temperature', name: 'temperature', spoken: '12 °C' }
    sheet = useSheet({ ...texts, onChange, optional: true, picker: () => null, value })
  })
  const press = (action: () => void) => {
    act(action)
    render()
  }
  press(() => sheet.show())
  press(() => sheet.clear())
  press(() => sheet.onPick(12))
  expect(value).toBeUndefined()
  press(() => sheet.show())
  press(() => sheet.onPick(14))
  expect(value).toBe(14)
})

it('is being entered while the sheet is open', () => {
  let sheet!: ReturnType<typeof useSheet<number>>
  draw(() => {
    const texts = { label: 'Temperature', name: 'temperature', spoken: '' }
    sheet = useSheet<number>({ ...texts, onChange: () => undefined, picker: () => null, value: undefined })
  })
  expect(useEntering).toHaveBeenLastCalledWith('temperature', false)
  act(() => sheet.show())
  expect(useEntering).toHaveBeenLastCalledWith('temperature', true)
  act(() => sheet.setOpen(false))
  expect(useEntering).toHaveBeenLastCalledWith('temperature', false)
})

it('says nothing and opens nothing while it waits for its value', () => {
  const onOpen = vi.fn()
  let sheet!: ReturnType<typeof useSheet<number>>
  draw(() => {
    const texts = { label: 'Temperature', name: 'temperature', spoken: '' }
    sheet = useSheet<number>({ ...texts, onChange: () => undefined, onOpen, picker: () => null, waiting: true })
  })
  expect(sheet.shown).toBe('')
  act(() => sheet.show())
  expect(sheet.open).toBe(false)
  expect(onOpen).not.toHaveBeenCalled()
})

it('closes the keyboard as it opens', () => {
  let sheet!: Pick<ReturnType<typeof useSheet>, 'open' | 'show'>
  const render = draw(() => {
    const texts = { label: 'Temperature', name: 'temperature', spoken: '12 °C' }
    sheet = useSheet({ ...texts, onChange: () => {}, picker: () => null, value: 12 })
  })
  expect(dismiss).not.toHaveBeenCalled()
  act(() => sheet.show())
  render()
  expect(dismiss).toHaveBeenCalledOnce()
  expect(sheet.open).toBe(true)
})
