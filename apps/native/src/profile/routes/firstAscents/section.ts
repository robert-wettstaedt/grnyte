import type { RowsState } from '../../../sync/read/missing'
import { placeOf, type RouteRow } from '../routes'
import type { FirstAscent } from './firstAscents'

/** What the section shows: nothing, that it could not be read, or its routes. */
export type Shown = 'failed' | 'none' | 'routes'

interface Reads {
  /** What the section showed last. */
  before: Shown
  /** Of the read of the first ascents. */
  list: RowsState
  /** Of the read of the routes that show. */
  rows: { failed: boolean; settled: boolean; shown: number }
  /** Every ascent has arrived, so nothing above the section will push it down. */
  whole: boolean
}

/** Nothing without a first ascent: a person cannot add one themselves, so an empty section would lead nowhere. */
export function shownOf({ before, list, rows, whole }: Reads): Shown {
  if (!whole) return 'none'
  // "Retry" must not take the pressed button away before the answer is there.
  const reading = list === 'loading' || (list === 'rows' && !rows.settled)
  if (list === 'failed' || (before === 'failed' && reading)) return 'failed'
  if (list !== 'rows') return 'none'
  if (rows.shown > 0 || !rows.settled) return 'routes'
  return rows.failed ? 'failed' : 'none'
}

/** The invitation of an empty logbook waits for the section, or it would jump up when the section comes. */
export const pendingOf = ({ before, list, logbook }: { before: Shown; list: RowsState; logbook: RowsState }) =>
  logbook === 'empty' && list === 'loading' && before !== 'failed'

/** The second line of a first ascent's row: "North Forest, Block 4 · 2024". Nothing while the place is on its way. */
export function placeLine(routes: readonly FirstAscent[]) {
  const years = new Map(routes.map(({ id, year }) => [id, year]))
  return (route: RouteRow) => {
    const places = placeOf(route)
    return places && [places, years.get(route.id)].filter(Boolean).join(' · ')
  }
}
