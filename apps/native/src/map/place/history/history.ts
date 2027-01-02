import type { MapView } from '../../camera/view'
import { idOf, markerKey } from '../../markers/places/places'

/** A row that a visit follows, as the device holds it now. */
export interface Followed {
  id: string
  kind: 'area' | 'block'
  nid: number
}

/** The places opened since the map was bare, newest last. */
export interface History {
  /** Counts visits and camera requests, so that no two are the same. */
  count: number
  /** What the camera moves for: the open place, or the `view` it had. Absent after a tap on the map. */
  move?: { request: number; view?: MapView }
  visits: readonly Visit[]
}

export interface Visit {
  /** The row of `uuid` has left the device, as a refused one does. Saved again it is this visit still. */
  gone?: true
  id: number
  /** `area-1`, `block-1` or `parking-1`, as the map's markers, or `RESULTS`. */
  key: string
  /** The row's own id, of a place made on this device: its number, and so its key, changes with the upload. */
  uuid?: string
  /** The camera when it was left for another place. */
  view?: MapView
}

export const CLOSED: History = { count: 0, visits: [] }

/** Opened from a list, a link or the row of its parent: the camera frames it. `view` is where the map looks now. */
export const ask = (history: History, key: string, view?: MapView, uuid?: string): History =>
  showAgain(add(history, key, view, uuid))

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

/** After a merge: every visit of `from` is one of `to`, which the camera frames where it is the open place. */
export function replaced({ count, move, visits }: History, from: string, to: string): History {
  // Without its `uuid`, or the visit would follow the source again.
  const renamed = visits.map((visit) => (visit.key === from ? { id: visit.id, key: to, view: visit.view } : visit))
  const left = renamed.filter(({ key }, at) => key !== renamed[at + 1]?.key)
  const opened = visits.at(-1)?.key === from
  return opened ? showAgain({ count, visits: left }) : { count, move, visits: left }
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

/**
 * The history after a read of `rows`: a visit made on this device gets its row's uuid, follows that row to its new
 * number, and is `gone` while the device has no such row. The same history when nothing changed.
 */
export const follow = (history: History, rows: readonly Followed[]): History =>
  moved(
    history,
    history.visits.map((visit) => {
      const row = rows.find(({ id, kind, nid }) =>
        visit.uuid == null ? visit.key === markerKey(kind, nid) : id === visit.uuid,
      )
      const key = row == null ? visit.key : markerKey(row.kind, row.nid)
      const [uuid, gone] = [row?.id ?? visit.uuid, visit.uuid != null && row == null ? (true as const) : undefined]
      return visit.uuid === uuid && visit.key === key && visit.gone === gone ? visit : { ...visit, gone, key, uuid }
    }),
  )

/** What to read for `follow`: the numbers of visits made on this device that have no uuid yet, and the uuids of the others. */
export function followed({ visits }: History) {
  const numbers = visits.filter(({ key, uuid }) => uuid == null && idOf(key) < 0).map(({ key }) => idOf(key))
  return { numbers, uuids: visits.flatMap(({ uuid }) => uuid ?? []) }
}

/** Gives every visit of the row `uuid` its new key. The visits stay the same ones. */
export const rekey = (history: History, uuid: string, key: string): History =>
  moved(
    history,
    history.visits.map((visit) => (visit.uuid === uuid && visit.key !== key ? { ...visit, key } : visit)),
  )

/** `uuid`: the row's own id, of a place made on this device. A visit with the same one is the same place. */
function add(given: History, key: string, view?: MapView, uuid?: string): History {
  const history = uuid == null ? given : rekey(given, uuid, key)
  const { count, visits } = history
  const open = visits.at(-1)
  if (open?.key === key) return history
  const before = open == null ? visits : [...visits.slice(0, -1), { ...open, view }]
  return { count: count + 1, visits: [...before, { id: count + 1, key, uuid }] }
}

/** The history with `visits`, the same ones under the keys of now. The same history when none changed. */
function moved(history: History, visits: readonly Visit[]): History {
  if (visits.every((visit, index) => visit === history.visits[index])) return history
  const open = visits.at(-1)?.key !== history.visits.at(-1)?.key
  // A camera request is told apart by the open key: under a new one it would frame the place a second time.
  return { ...history, move: open && history.move?.view == null ? undefined : history.move, visits }
}
