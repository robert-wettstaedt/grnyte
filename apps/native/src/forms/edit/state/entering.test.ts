// @vitest-environment jsdom
import { act, createElement } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { EnteringContext, useEntering, useEnteringFields } from './entering'

const system = vi.hoisted(() => ({ hide: undefined as (() => void) | undefined, OS: 'ios' }))
vi.mock('react-native', () => ({
  Keyboard: {
    addListener: (_event: string, run: () => void) => {
      system.hide = run
      return { remove: () => void (system.hide = undefined) }
    },
  },
  Platform: system,
}))

beforeEach(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true))
afterEach(() => vi.unstubAllGlobals())

type Shown = Record<string, boolean>

/** A form with fields that are being entered while they are `true`. */
function start(OS = 'ios') {
  system.OS = OS
  let form!: ReturnType<typeof useEnteringFields>
  const Field = ({ name, on }: { name: string; on: boolean }) => {
    useEntering(name, on)
    return null
  }
  const Form = ({ fields }: { fields: Shown }) => {
    form = useEnteringFields()
    const drawn = Object.entries(fields).map(([name, on]) => createElement(Field, { key: name, name, on }))
    return createElement(EnteringContext, { value: form.context }, drawn)
  }
  const root = createRoot(document.createElement('div'))
  return {
    focus: (name: string, on: boolean) => act(() => form.context.focus(name, on)),
    has: (name: string) => form.entering(name),
    show: (fields: Shown) => act(() => root.render(createElement(Form, { fields }))),
  }
}

it('knows a field while it is being entered, until that ends or the field goes', () => {
  const { has, show } = start()
  show({ grade: true, tags: true, year: false })
  expect([has('grade'), has('tags'), has('year')]).toEqual([true, true, false])
  show({ grade: false })
  expect([has('grade'), has('tags')]).toEqual([false, false])
})

it('does nothing without a form', () => {
  const Field = () => {
    useEntering('tags', true)
    return null
  }
  const root = createRoot(document.createElement('div'))
  expect(() => act(() => root.render(createElement(Field)))).not.toThrow()
})

it('keeps the focus of the next field, whichever of the two reports first', () => {
  const { focus, has, show } = start()
  show({})
  focus('name', true)
  focus('year', true)
  focus('name', false)
  expect([has('name'), has('year')]).toEqual([false, true])
  focus('year', false)
  focus('name', true)
  expect([has('name'), has('year')]).toEqual([true, false])
})

it('takes a closed keyboard for the end of the focus on iOS, which can keep it to itself', () => {
  const { focus, has, show } = start()
  show({ tags: true })
  focus('name', true)
  act(() => system.hide?.())
  expect([has('name'), has('tags')]).toEqual([false, true])
})

it('keeps the focus on Android, where the keyboard closes without the field being left', () => {
  const { focus, has, show } = start('android')
  show({})
  focus('name', true)
  act(() => system.hide?.())
  expect(has('name')).toBe(true)
})
