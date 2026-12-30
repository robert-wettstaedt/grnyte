import { createContext, use, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { HostInstance, ScrollViewInstance } from 'react-native'
import type { Target } from './scrollToRow'

type Edges = { bottom: number; top: number }

/** A form's rows by the name of their field, for its scroll to a refused one: what `id` is on iOS. */
export const RowsContext = createContext<Map<string, HostInstance> | undefined>(undefined)

/** How far to scroll until the row stands in the view with the padding around it. One higher than that shows its end, with the error. */
export function distanceTo(row: Edges, view: Edges, padding: Edges) {
  const below = row.bottom + padding.bottom - view.bottom
  const above = row.top - padding.top - view.top
  return Math.max(below, Math.min(above, 0))
}

/** The ref for the outermost view of a field's row. */
export function useRow(name: string | undefined) {
  const rows = use(RowsContext)
  return (row: HostInstance | null) => {
    if (name == null || row == null || rows == null) return
    rows.set(name, row)
    return () => void rows.delete(name)
  }
}

/** Brings the row of `target` into view each time it is asked for. `rows` is for `RowsContext`, `scroll` for the form's scroll view. */
export function useScrollToRow(target: Target | undefined, animated: boolean, padding: Edges) {
  const scroll = useRef<ScrollViewInstance>(null)
  const [rows] = useState(() => new Map<string, HostInstance>())
  const show = useEffectEvent((room = padding) => {
    const view = scroll.current?.getNativeScrollRef() as HostInstance | null | undefined
    const content = view?.firstElementChild?.getBoundingClientRect()
    const row = rows.get(target?.row ?? '')?.getBoundingClientRect()
    if (view == null || content == null || row == null) return
    const seen = view.getBoundingClientRect()
    const distance = distanceTo(row, seen, room)
    // Any call would stop a scroll that the person has started.
    if (distance !== 0) scroll.current?.scrollTo({ animated, y: seen.top - content.top + distance })
  })
  const ask = target?.ask
  useEffect(() => {
    if (ask != null) show()
  }, [ask])
  const focused = target?.focused
  useEffect(() => {
    if (!focused) return
    // Once the keyboard is open Android scrolls to the field's top, which on a phone on its side can leave the error covered.
    // shortcut: a fixed wait for that scroll, until something reports its end. A later keyboard can belong to another page.
    const after = setTimeout(() => show({ bottom: 0, top: 0 }), 700)
    return () => clearTimeout(after)
  }, [ask, focused])
  return { rows, scroll }
}
