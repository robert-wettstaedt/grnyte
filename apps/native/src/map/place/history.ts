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
  /** `area-1`, `block-1` or `parking-1`, as the map's markers, or `RESULTS`. */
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

/** Without the visit that went, else without the open one. One that the system swiped away can lie below a place opened
 *  since, which stays. */
export function back(history: History, id = history.visits.at(-1)?.id): History {
  const { count, visits } = history
  if (id !== visits.at(-1)?.id) return { ...history, visits: visits.filter((visit) => visit.id !== id) }
  const left = visits.slice(0, -1)
  const view = left.at(-1)?.view
  return { count: count + 1, move: view && { request: count + 1, view }, visits: left }
}

/** Back to the search results where the place was opened from them, else to the bare map. The camera stays. */
export function close({ count, visits }: History): History {
  const below = visits.length > 1 && visits[0].key === RESULTS
  return { count, visits: below ? visits.slice(0, 1) : [] }
}

/** The key of the search results, which stand in the history as a place does. */
export const RESULTS = 'results'

/** The results as the first step, alone. A search that was `sent` asks the camera, and is a new page, which starts at
 *  its top. */
export function showResults({ count, visits }: History, sent: boolean): History {
  const page = !sent && visits[0]?.key === RESULTS ? visits[0] : { id: count + 1, key: RESULTS }
  return { count: count + 1, move: sent ? { request: count + 1 } : undefined, visits: [{ id: page.id, key: RESULTS }] }
}

/** Without the results. A place opened from them stays. */
export const endSearch = ({ count, visits }: History): History => ({
  count,
  visits: visits.filter(({ key }) => key !== RESULTS),
})

function add(history: History, key: string, view?: MapView): History {
  const { count, visits } = history
  const open = visits.at(-1)
  if (open?.key === key) return history
  const before = open == null ? visits : [...visits.slice(0, -1), { ...open, view }]
  return { count: count + 1, visits: [...before, { id: count + 1, key }] }
}
