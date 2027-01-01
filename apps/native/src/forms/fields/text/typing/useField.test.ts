// @vitest-environment jsdom
import { act, createElement, useLayoutEffect } from 'react'
// @ts-expect-error -- its types are not installed, and only this test needs it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EnteringContext } from '../../../edit/state/entering'
import type { Held } from '../../check/fieldProps'
import { useField } from './useField'

/** What the UI thread and then JS still have to do, in order. */
const queued = vi.hoisted(() => ({ rn: [] as (() => void)[], ui: [] as (() => void)[] }))
const said = vi.hoisted(() => ({ cleared: vi.fn() }))
vi.mock('react-native-worklets', () => ({
  scheduleOnRN: (run: () => void) => void queued.rn.push(run),
  scheduleOnUI: (run: (...args: unknown[]) => void, ...args: unknown[]) => void queued.ui.push(() => run(...args)),
}))
vi.mock('react-native', () => ({}))
vi.mock('../../../../ui/a11y/sayCleared', () => ({ sayCleared: said.cleared }))
vi.mock('../../check/useCheck', () => ({ useCheck: () => ({ onFocusChange: () => true }) }))

const entering = { focus: vi.fn(), hold: vi.fn() }

const flush = (queue: (() => void)[]) => act(() => queue.splice(0).forEach((run) => run()))
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

type Side = 'mine' | 'theirs' | undefined

/** The text that the system's field holds. */
function nativeText(native: string) {
  return {
    get: () => native,
    set: (now: string) => void (native = now),
    get value() {
      return native
    },
    set value(now: string) {
      native = now
    },
  }
}

/** A field in a form that keeps a text for each side. */
function start(first?: Side, tidy?: (text: string) => string) {
  const form = { mine: 'North face', theirs: 'Northern face' }
  const text = nativeText(form.mine)
  let field!: ReturnType<typeof useField>
  let side = first
  let atCommit: (() => void) | undefined
  function Field({ version }: { version: Side }) {
    const chosen = version ?? 'mine'
    const onChangeText = (now: string) => void (form[chosen] = now)
    field = useField({ label: 'Name', name: 'name', onChangeText, tidy, value: form[chosen], version }, text)
    useLayoutEffect(() => {
      atCommit?.()
      atCommit = undefined
    })
    return null
  }
  const root = createRoot(document.createElement('div'))
  /** `then` runs right after the screen has the new version, before anything that React does later. */
  const pick = (version: Side, then?: () => void) => {
    atCommit = then
    side = version
    act(() => root.render(createElement(EnteringContext, { value: entering }, createElement(Field, { version }))))
  }
  /** A key changes the native text at once, and tells JS when `arrives` is called. */
  const key = (letter: string) => {
    text.value += letter
    const said = text.value
    return () => {
      act(() => field.onChangeText(said))
      pick(side)
    }
  }
  pick(first)
  return { field: () => field, form, key, pick, text, unmount: () => act(() => root.unmount()) }
}

describe('clearing a field', () => {
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.useFakeTimers()
    said.cleared.mockClear()
    queued.rn = []
    queued.ui = []
  })
  const land = () => {
    flush(queued.ui)
    flush(queued.rn)
  }
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('empties the native text and the form, says so, and takes the next key', () => {
    const { field, form, key, pick, text } = start()
    act(() => field().clear())
    expect(form.mine).toBe('')
    pick(undefined)
    land()
    expect(text.get()).toBe('')
    expect(said.cleared).toHaveBeenCalledWith('Name')
    key('a')()
    expect(form.mine).toBe('a')
  })

  it.each([undefined, 'mine'] as const)('keeps no key that the emptied text took with it, version %s', (side) => {
    const { field, form, key, pick, text } = start(side)
    act(() => field().clear())
    pick(side)
    key('a')()
    land()
    expect(text.get()).toBe('')
    expect(form.mine).toBe('')
  })

  it('stores no key of the old text that is told of after the text went', () => {
    const { field, form, key, pick } = start()
    act(() => field().clear())
    pick(undefined)
    const late = key('a')
    land()
    late()
    expect(form.mine).toBe('')
  })

  it('leaves a version alone that is chosen before the text went', () => {
    const { field, form, key, pick, text } = start('mine')
    act(() => field().clear())
    pick('theirs')
    land()
    key('a')()
    expect(form).toEqual({ mine: '', theirs: 'Northern face' })
    wait(150)
    land()
    expect(text.get()).toBe('Northern face')
    expect(form).toEqual({ mine: '', theirs: 'Northern face' })
  })

  it('catches up with a key typed right after the text went', () => {
    const { field, form, key, pick } = start()
    act(() => field().clear())
    pick(undefined)
    flush(queued.ui)
    key('a')()
    flush(queued.rn)
    expect(form.mine).toBe('a')
  })

  it('stays empty when the field is left before the text went', () => {
    const { field, form, pick } = start(undefined, (text) => text.trim())
    act(() => field().clear())
    pick(undefined)
    act(() => field().onFocusChange(false))
    expect(form.mine).toBe('')
    land()
    expect(form.mine).toBe('')
  })

  it('leaves both versions alone while another one is on its way', () => {
    const { field, form, pick } = start('mine')
    pick('theirs')
    act(() => field().clear())
    expect(form).toEqual({ mine: 'North face', theirs: 'Northern face' })
    expect(said.cleared).not.toHaveBeenCalled()
  })
})

it('tells the form that it has the focus, and that it lost it or went', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const { field, unmount } = start()
  act(() => field().onFocusChange(true))
  expect(entering.focus).toHaveBeenLastCalledWith('name', true)
  act(() => field().onFocusChange(false))
  expect(entering.focus).toHaveBeenLastCalledWith('name', false)
  act(() => field().onFocusChange(true))
  unmount()
  expect(entering.focus).toHaveBeenLastCalledWith('name', false)
  vi.unstubAllGlobals()
})

describe('useField with versions', () => {
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.useFakeTimers()
    queued.rn = []
    queued.ui = []
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('writes the other text once the old one is out of sight', () => {
    const { field, form, key, pick, text } = start('mine')
    key('!')()
    pick('theirs')
    expect(field().hidden).toBe(true)
    wait(149)
    flush(queued.ui)
    expect(text.get()).toBe('North face!')
    wait(1)
    flush(queued.ui)
    expect(text.get()).toBe('Northern face')
    flush(queued.rn)
    expect(field().hidden).toBe(false)
    key('?')()
    expect(form).toEqual({ mine: 'North face!', theirs: 'Northern face?' })
  })

  it('stores no key of the old text as the other version, whenever it arrives', () => {
    const { form, key, pick } = start('mine')
    pick('theirs')
    key('a')()
    const late = key('b')
    wait(150)
    const later = key('c')
    flush(queued.ui)
    late()
    flush(queued.rn)
    later()
    expect(form).toEqual({ mine: 'North face', theirs: 'Northern face' })
  })

  it('catches up with a key typed between the write and its report', () => {
    const { form, key, pick } = start('mine')
    pick('theirs')
    wait(150)
    flush(queued.ui)
    key('!')()
    expect(form.theirs).toBe('Northern face')
    flush(queued.rn)
    expect(form.theirs).toBe('Northern face!')
  })

  it('writes the own text again when the choice goes back before the other one came', () => {
    const { field, form, key, pick, text } = start('mine')
    pick('theirs')
    wait(50)
    key('a')()
    pick('mine')
    wait(0)
    flush(queued.ui)
    flush(queued.rn)
    expect(text.get()).toBe('North face')
    expect(form.mine).toBe('North face')
    expect(field().hidden).toBe(false)
  })

  it('takes no report of a write that another one follows', () => {
    const { form, key, pick, text } = start('mine')
    pick('theirs')
    wait(150)
    flush(queued.ui)
    pick('mine')
    pick('theirs')
    text.set('North face')
    flush(queued.rn)
    key('a')()
    expect(form.theirs).toBe('Northern face')
    wait(150)
    flush(queued.ui)
    flush(queued.rn)
    expect(text.get()).toBe('Northern face')
  })

  it('takes no report that comes as the choice goes back', () => {
    const { form, pick, text } = start('mine')
    pick('theirs')
    wait(150)
    flush(queued.ui)
    pick('mine', () => queued.rn.splice(0).forEach((run) => run()))
    wait(150)
    flush(queued.ui)
    flush(queued.rn)
    expect(text.get()).toBe('North face')
    expect(form).toEqual({ mine: 'North face', theirs: 'Northern face' })
  })

  it('leaves the text alone when a first version comes or the last one goes', () => {
    const { field, form, key, pick } = start()
    key('a')()
    pick('mine')
    key('b')()
    pick(undefined)
    key('c')()
    wait(500)
    expect(queued.ui).toHaveLength(0)
    expect(field().hidden).toBe(false)
    expect(form.mine).toBe('North faceabc')
  })

  it('still writes the chosen text when the version goes in the middle of a swap', () => {
    const { field, key, pick, text } = start('theirs')
    pick('mine')
    wait(50)
    key('a')()
    pick(undefined)
    expect(field().hidden).toBe(false)
    wait(0)
    flush(queued.ui)
    flush(queued.rn)
    expect(text.get()).toBe('North face')
  })

  it('reads nothing once it is gone', () => {
    const { pick, text, unmount } = start('mine')
    pick('theirs')
    wait(150)
    flush(queued.ui)
    unmount()
    const get = vi.spyOn(text, 'get')
    flush(queued.rn)
    expect(get).not.toHaveBeenCalled()
  })

  it.each([
    [undefined, undefined],
    [undefined, '0'],
    ['0', '1'],
  ])(
    'writes a value it waited for without a fade and reports nothing to the form, version %s then %s',
    (before, version) => {
      const text = nativeText('')
      const onChangeText = vi.fn()
      let field!: ReturnType<typeof useField>
      function Field(held: Held<string> & { version?: string }) {
        field = useField({ label: 'Name', name: 'name', onChangeText, ...held }, text)
        return null
      }
      const root = createRoot(document.createElement('div'))
      act(() => root.render(createElement(Field, { version: before, waiting: true })))
      act(() => field.onChangeText(''))
      act(() => root.render(createElement(Field, { value: 'North face', version })))
      expect(field.hidden).toBe(false)
      wait(0)
      flush(queued.ui)
      flush(queued.rn)
      expect(text.value).toBe('North face')
      expect(onChangeText).not.toHaveBeenCalled()

      text.value += '!'
      act(() => field.onChangeText(text.value))
      expect(onChangeText.mock.calls).toEqual([['North face!']])
      act(() => root.unmount())
    },
  )
})
