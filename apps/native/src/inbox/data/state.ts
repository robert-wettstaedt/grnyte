import type { ReadAnswer } from '@grnyte/shared/markdown/unresolved'
import { rowsState, type Read, type RowsState } from '../../sync/read/missing'

export type InboxState = 'answered' | 'arriving' | Exclude<RowsState, 'rows'>

/** What the inbox shows. With rows: `arriving` while newer ones may be on their way, else `answered`, offline too.
 *  `shown`: how many rows the page lists. */
export function inboxState(read: Read, answer: ReadAnswer, shown: number): InboxState {
  const state = rowsState({ offline: answer === 'unanswered', read, shown, synced: answer === 'answered' })
  if (state !== 'rows') return state
  return answer === 'arriving' ? 'arriving' : 'answered'
}
