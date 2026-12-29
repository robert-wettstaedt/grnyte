import type { RefObject } from 'react'

/** What a field's native part can do. */
export type Focusable = { blur: () => Promise<void>; focus: () => Promise<void> }

const TRIES = 3
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Asks a field for the focus until `settled` or the last try, then calls `done`. Returns what ends that.
 * The first try waits: iOS has to bring a dropped row back, and Android's bar swaps its spinner for the action.
 */
export function keepFocusing(field: RefObject<Focusable | null>, settled: () => boolean, done: () => void) {
  let over = false
  const ask = async (tried: number) => {
    if (settled()) return done()
    if (tried > 0) {
      // SwiftUI still owes the focus of the last try, and ignores the next one until it is taken back.
      await field.current?.blur()
      // Both in one of its updates are no change to it.
      await wait(50)
      if (over) return
      if (settled()) return done()
    }
    if (tried === TRIES) return done()
    await field.current?.focus()
    // Counted from the answer: on a busy phone, a try that comes too early closes the keyboard that is just opening.
    if (!over) next = setTimeout(() => void ask(tried + 1), 500)
  }
  let next = setTimeout(() => void ask(0), 300)
  return () => {
    over = true
    clearTimeout(next)
  }
}
