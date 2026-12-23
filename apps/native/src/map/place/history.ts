import type { MapView } from '../camera/view'

/** The places opened since the map was bare, newest last. */
export interface History {
  /** Counts visits and camera requests, so that no two are the same. */
  count: number
  /** What the camera moves for: the open place, or the `view` it had. Absent after a tap on the map. */
  move?: { request: number; view?: MapView }
  visits: readonly Visit[]
}

export interface Visit {
  id: number
  /** `area-1`, `block-1` or `parking-1`, as the map's markers. */
  key: string
  /** The camera when it was left for another place. */
  view?: MapView
}

export const CLOSED: History = { count: 0, visits: [] }

/** Opened from a list, a link or the row of its parent: the camera frames it. `view` is where the map looks now. */
export const ask = (history: History, key: string, view?: MapView): History => showAgain(add(history, key, view))

/** Opened by its marker. */
export const tap = (history: History, key: string, view?: MapView): History => add(history, key, view)

export const showAgain = ({ count, visits }: History): History => ({
  count: count + 1,
  move: { request: count + 1 },
  visits,
})

export function back({ count, visits }: History): History {
  const left = visits.slice(0, -1)
  const view = left.at(-1)?.view
  return { count: count + 1, move: view && { request: count + 1, view }, visits: left }
}

export const close = ({ count }: History): History => ({ count, visits: [] })

function add(history: History, key: string, view?: MapView): History {
  const { count, visits } = history
  const open = visits.at(-1)
  if (open?.key === key) return history
  const before = open == null ? visits : [...visits.slice(0, -1), { ...open, view }]
  return { count: count + 1, visits: [...before, { id: count + 1, key }] }
}
