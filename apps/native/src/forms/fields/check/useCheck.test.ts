// @vitest-environment jsdom
import { act, createElement } from 'react'
// @ts-expect-error -- its types are not installed, and only this test needs it
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { CheckContext, type Check } from './CheckContext'
import type { Held } from './fieldProps'
import { useCheck } from './useCheck'

vi.mock('react-native', () => ({ AccessibilityInfo: { announceForAccessibility: vi.fn() } }))
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

it('a refusal that is there before the value is about the value that arrives', () => {
  const show = vi.fn()
  const check: Check = { asked: 0, claim: () => true, refusal: { code: 'refused', field: 'name' }, show }
  let field!: ReturnType<typeof useCheck>
  function Field(held: Held<string>) {
    field = useCheck({ label: 'Name', name: 'name', ...held })
    return null
  }
  const root = createRoot(document.createElement('div'))
  const draw = (held: Held<string>) =>
    act(() => root.render(createElement(CheckContext, { value: check }, createElement(Field, held))))

  draw({ waiting: true })
  expect(field.failed).toBe(false)
  expect(show).not.toHaveBeenCalled()

  draw({ value: 'North face' })
  expect(field.failed).toBe(true)
  expect(show).toHaveBeenCalledWith('name')

  draw({ value: 'North' })
  expect(field.failed).toBe(false)
})
