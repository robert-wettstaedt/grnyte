import { m } from '../../../../paraglide/messages'
import type { RowsState } from '../../../../sync/read/missing'

/** The line that counts all ascents: its words, none yet while the logbook is on its way, or no line when it cannot come. */
export function countOf(state: RowsState, count: number): undefined | { value: string | undefined } {
  if (state === 'rows') return { value: m.ascents_count({ count }) }
  return state === 'loading' ? { value: undefined } : undefined
}
