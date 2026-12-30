// @vitest-environment jsdom
import { act, createElement, useLayoutEffect, useRef } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Refusal } from '../auth/api'
import { m } from '../paraglide/messages'
import type { Action } from './actions/bar'
import { CheckContext } from './fields/check/CheckContext'
import { useCheck } from './fields/check/useCheck'
import { useFormCheck } from './useFormCheck'

const system = vi.hoisted(() => ({ OS: 'ios' }))
const said = vi.hoisted(() => ({ aloud: [] as string[], dialogs: [] as unknown[], vibrations: 0 }))
vi.mock('react-native', () => ({
  AccessibilityInfo: { announceForAccessibility: (text: string) => void said.aloud.push(text) },
  Keyboard: { dismiss: () => undefined },
  Platform: system,
}))
vi.mock('../feedback/haptics', () => ({ saveFailed: () => void said.vibrations++ }))
vi.mock('../ui/confirm/confirm', () => ({ notify: (notice: unknown) => void said.dialogs.push(notice) }))

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const refused = (field: string): Refusal => ({ code: 'refused', field })

/**
 * A form of a name, which is typed, and a grade, which is not. `back`: when the name's row is there again. As in Expo UI
 * a request before that is lost, and stands in the way of the next one until `blur` takes it back.
 */
function start({ back = 0, name = 'Egg' } = {}) {
  const since = Date.now()
  let owed = false
  let form!: ReturnType<typeof useFormCheck>
  let asks = 0
  let tapNote!: () => void
  function Name() {
    const { onFocusChange } = useCheck(
      { empty: name === '', label: 'Name', name: 'name', value: name },
      useRef({
        blur: async () => void (owed = false),
        focus: async () => {
          asks++
          if (!owed && Date.now() - since >= back) onFocusChange(true)
          owed = true
        },
      }),
    )
    return null
  }
  function Grade() {
    useCheck({ label: 'Grade', name: 'gradeFk', value: undefined as number | undefined })
    return null
  }
  function Note() {
    const { onFocusChange } = useCheck({ label: 'Note', name: 'note', optional: true, value: '' }, useRef(null))
    useLayoutEffect(() => void (tapNote = () => onFocusChange(true)))
    return null
  }
  function Form({ refusal }: { refusal?: Refusal }) {
    const action: Action = { incomplete: true, label: 'Save', onPress: () => undefined }
    const now = useFormCheck(action, refusal)
    useLayoutEffect(() => void (form = now))
    return createElement(
      CheckContext,
      { value: now.check },
      createElement(Name),
      createElement(Grade),
      createElement(Note),
    )
  }
  const root = createRoot(document.createElement('div'))
  const refuse = (refusal?: Refusal) => act(() => root.render(createElement(Form, { refusal })))
  refuse()
  const press = () => {
    act(() => form.press())
    wait(100)
  }
  return { asks: () => asks, press, refuse, tapNote: () => act(() => tapNote()), target: () => form.target }
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  system.OS = 'ios'
  said.aloud = []
  said.dialogs = []
  said.vibrations = 0
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('goes nowhere until a field fails', () => {
  expect(start().target()).toBeUndefined()
})

it('goes to the refused field, and again when it is refused again', () => {
  const form = start()
  form.refuse(refused('gradeFk'))
  expect(form.target()).toEqual({ ask: 1, focused: false, row: 'gradeFk' })
  form.refuse(refused('gradeFk'))
  expect(form.target()).toEqual({ ask: 2, focused: false, row: 'gradeFk' })
})

it('goes to the first of two empty fields', () => {
  const form = start({ name: '' })
  form.press()
  expect(form.target()).toEqual({ ask: 1, focused: false, row: 'name' })
})

it('says nothing more about a field that took the focus', () => {
  start().refuse(refused('name'))
  wait(1000)
  expect(said).toMatchObject({ aloud: [], dialogs: [] })
})

it('gives the focus to a field whose row comes back late', async () => {
  start({ back: 500 }).refuse(refused('name'))
  await act(() => vi.advanceTimersByTimeAsync(1000))
  expect(said).toMatchObject({ aloud: [], dialogs: [] })
})

it('says nothing about a field that gets the focus with the last try', async () => {
  start({ back: 1000 }).refuse(refused('name'))
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(said).toMatchObject({ aloud: [], dialogs: [] })
})

it('reads out a field that never gets the focus', async () => {
  start({ back: Infinity }).refuse(refused('name'))
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(said.aloud).toEqual([expect.stringMatching(/^Name, .+/)])
})

it('leaves the focus to another field that was tapped meanwhile', async () => {
  const form = start({ back: Infinity })
  form.refuse(refused('name'))
  await act(() => vi.advanceTimersByTimeAsync(400))
  const asks = form.asks()
  form.tapNote()
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(form.asks()).toBe(asks)
  expect(form.target()).toEqual({ ask: 1, focused: false, row: 'name' })
})

it('still tells a refusal when another field is tapped before the first try', async () => {
  const form = start()
  form.refuse(refused('name'))
  form.tapNote()
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(form.asks()).toBe(0)
  expect(said.aloud).toEqual([expect.stringMatching(/^Name, .+/)])
})

it('scrolls once more after half a second, as a touch stops the first one', () => {
  const form = start()
  form.refuse(refused('gradeFk'))
  wait(2000)
  expect(form.target()).toEqual({ ask: 2, focused: false, row: 'gradeFk' })
})

it('does not scroll again once a field has the focus', () => {
  const form = start()
  form.refuse(refused('gradeFk'))
  form.tapNote()
  wait(2000)
  expect(form.target()).toEqual({ ask: 1, focused: false, row: 'gradeFk' })
})

it('knows when the refused field has the focus, for the scroll that clears the keyboard', () => {
  const form = start()
  form.refuse(refused('name'))
  expect(form.target()).toEqual({ ask: 1, focused: false, row: 'name' })
  wait(300)
  expect(form.target()).toEqual({ ask: 1, focused: true, row: 'name' })
})

it('reads out a field that takes no focus, without a dialog', () => {
  start().refuse(refused('gradeFk'))
  wait(999)
  expect(said.aloud).toEqual([])
  wait(1)
  expect(said.aloud).toEqual([expect.stringMatching(/^Grade, .+/)])
  expect(said.dialogs).toEqual([])
})

it('reads out an empty field once on Android, and on iOS also says at the press that one is missing', () => {
  start().press()
  wait(1000)
  expect(said.aloud).toEqual([m.form_required(), `Grade, ${m.form_required()}`])
  said.aloud = []
  system.OS = 'android'
  start().press()
  wait(1000)
  expect(said.aloud).toEqual([`Grade, ${m.form_required()}`])
})

it('goes to a refusal that was read before and reads it out, without the vibration of a failure', () => {
  const form = start()
  form.refuse({ ...refused('gradeFk'), known: true })
  wait(1000)
  expect(form.target()?.row).toBe('gradeFk')
  expect(said).toMatchObject({ aloud: [expect.stringMatching(/^Grade, .+/)], dialogs: [], vibrations: 0 })
  form.refuse(refused('gradeFk'))
  expect(said.vibrations).toBe(1)
})

it('tells a refusal of no field of the page in a dialog, and goes nowhere', () => {
  const form = start()
  form.refuse(refused('email'))
  expect(said.dialogs).toHaveLength(1)
  expect(form.target()).toBeUndefined()
})
