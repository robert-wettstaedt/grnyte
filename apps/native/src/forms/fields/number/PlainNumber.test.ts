// @vitest-environment jsdom
import { act, createElement } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { TextFieldProps } from '../text/field'
import { PlainNumber } from './PlainNumber'

const drawn = vi.hoisted(() => ({ last: undefined as TextFieldProps | undefined }))
vi.mock('../text/TextField', () => ({
  TextField: (props: TextFieldProps) => {
    drawn.last = props
    return null
  },
}))

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))
afterEach(() => vi.unstubAllGlobals())

it('shows a number that arrives, and tells the form nothing', () => {
  const onChange = vi.fn()
  const field = { label: 'Year', max: 9999, min: 0, name: 'year', onChange }
  const root = createRoot(document.createElement('div'))
  act(() => root.render(createElement(PlainNumber, { ...field, waiting: true })))
  expect(drawn.last).toMatchObject({ waiting: true })
  expect(drawn.last?.value).toBeUndefined()
  act(() => root.render(createElement(PlainNumber, { ...field, value: 1994 })))
  expect(drawn.last?.waiting).toBeFalsy()
  expect(drawn.last?.value).toBe('1994')
  expect(onChange).not.toHaveBeenCalled()
  act(() => root.unmount())
})
