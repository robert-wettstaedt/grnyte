// @vitest-environment jsdom
import { act, createElement } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CheckContext, type Check } from '../check/CheckContext'
import { useCheck } from '../check/useCheck'
import { useRowKey } from './useRowKey'

vi.mock('react-native', () => ({ AccessibilityInfo: { announceForAccessibility: () => undefined } }))

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))
afterEach(() => vi.unstubAllGlobals())

const newCheck = (): Check => ({ asked: 0, claim: () => false })

it('is a new row with each check that brings or takes its error, and the same one while the control is used', () => {
  let key = -1
  function Row({ failed }: { failed: boolean }) {
    key = useRowKey(failed)
    return null
  }
  const root = createRoot(document.createElement('div'))
  const keyWith = (check: Check, failed: boolean) => {
    act(() => root.render(createElement(CheckContext, { value: check }, createElement(Row, { failed }))))
    return key
  }
  const first = newCheck()
  const fine = keyWith(first, false)
  expect(keyWith(newCheck(), false)).toBe(fine)
  const refused = newCheck()
  const failing = keyWith(refused, true)
  expect(failing).not.toBe(fine)
  // Another value, and back to the refused one.
  expect(keyWith(refused, false)).toBe(failing)
  expect(keyWith(refused, true)).toBe(failing)
  const again = keyWith(newCheck(), true)
  expect(again).not.toBe(failing)
  expect(keyWith(newCheck(), false)).not.toBe(again)
})

it('is a new row when a value is refused that was changed since the form opened', () => {
  let shown = { failed: false, key: -1 }
  function Row({ value }: { value: number }) {
    const { failed } = useCheck({ label: 'Degrees', name: 'degrees', value })
    shown = { failed, key: useRowKey(failed) }
    return null
  }
  const root = createRoot(document.createElement('div'))
  const draw = (check: Check, value: number) =>
    act(() => root.render(createElement(CheckContext, { value: check }, createElement(Row, { value }))))
  const first = newCheck()
  draw(first, 8)
  draw(first, 10)
  const before = shown.key
  draw({ ...newCheck(), refusal: { code: 'refused', field: 'degrees' } }, 10)
  expect(shown.failed).toBe(true)
  expect(shown.key).not.toBe(before)
})
