// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { draw } from './hook.harness'
import type { SheetFieldProps } from './sheet'
import { useSheet } from './useSheet'

vi.mock('react-native', () => ({ AccessibilityInfo: {} }))

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))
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
