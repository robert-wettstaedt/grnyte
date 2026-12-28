// @vitest-environment jsdom
import { act, createElement, useLayoutEffect } from 'react'
// @ts-expect-error -- its types are not installed, and only this test needs it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useField } from './useField'

/** What the UI thread and then JS still have to do, in order. */
const queued = vi.hoisted(() => ({ rn: [] as (() => void)[], ui: [] as (() => void)[] }))
vi.mock('react-native-worklets', () => ({
  scheduleOnRN: (run: () => void) => void queued.rn.push(run),
  scheduleOnUI: (run: (...args: unknown[]) => void, ...args: unknown[]) => void queued.ui.push(() => run(...args)),
}))
vi.mock('../../check/useCheck', () => ({ useCheck: () => ({ onFocusChange: () => true }) }))

const flush = (queue: (() => void)[]) => act(() => queue.splice(0).forEach((run) => run()))
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

type Side = 'mine' | 'theirs' | undefined

/** A field in a form that keeps a text for each side. */
function start(first?: Side) {
  const form = { mine: 'North face', theirs: 'Northern face' }
  let native = form.mine
  const text = {
    get: () => native,
    set: (now: string) => void (native = now),
    get value() {
      return native
    },
    set value(now: string) {
      native = now
    },
  }
  let field!: ReturnType<typeof useField>
  let side = first
  let atCommit: (() => void) | undefined
  function Field({ version }: { version: Side }) {
    const chosen = version ?? 'mine'
    const onChangeText = (now: string) => void (form[chosen] = now)
    field = useField({ label: 'Name', name: 'name', onChangeText, value: form[chosen], version }, text)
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
    act(() => root.render(createElement(Field, { version })))
  }
  /** A key changes the native text at once, and tells JS when `arrives` is called. */
  const key = (letter: string) => {
    native += letter
    const said = native
    return () => {
      act(() => field.onChangeText(said))
      pick(side)
    }
  }
  pick(first)
  return { field: () => field, form, key, pick, text, unmount: () => act(() => root.unmount()) }
}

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
})
