// @vitest-environment jsdom
import { act, createElement } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useDelayedTrue } from './useDelayedTrue'

let host: HTMLDivElement
let root: ReturnType<typeof createRoot>
let shown = false
let setValue!: (value: boolean) => void

function Probe() {
  const delayed = useDelayedTrue(shown, 500)
  return createElement('span', { 'data-delayed': String(delayed) })
}

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const delayedNow = () => host.querySelector('span')?.getAttribute('data-delayed') === 'true'

beforeEach(() => {
  vi.useFakeTimers()
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  shown = true
  setValue = (value: boolean) => {
    shown = value
    root.render(createElement(Probe))
  }
  act(() => root.render(createElement(Probe)))
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.useRealTimers()
})

it('stays false until the time has passed, then turns true', () => {
  expect(delayedNow()).toBe(false)
  wait(499)
  expect(delayedNow()).toBe(false)
  wait(1)
  expect(delayedNow()).toBe(true)
})

it('clears its timer when unmounted before the wait ends', () => {
  const clear = vi.spyOn(globalThis, 'clearTimeout')
  act(() => root.unmount())
  expect(clear).toHaveBeenCalled()
  clear.mockRestore()
  root = createRoot(host)
})

it('goes back to false at once when the value turns false, and starts the wait again', () => {
  wait(500)
  expect(delayedNow()).toBe(true)
  act(() => setValue(false))
  expect(delayedNow()).toBe(false)
  act(() => setValue(true))
  wait(400)
  expect(delayedNow()).toBe(false)
  wait(100)
  expect(delayedNow()).toBe(true)
})
