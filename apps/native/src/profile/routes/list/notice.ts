import type { RowsState } from '../../../sync/read/missing'
import type { ContentNoticeProps } from '../../../ui/notice/props'
import { readNotice } from '../../../ui/notice/readNotice'

/** What a list without routes says, in its own words. */
export type EmptyNotice = Pick<ContentNoticeProps, 'description' | 'icon' | 'title'>

/** What stands in for the rows of a list, and nothing while there are some or may be. */
export function listNotice(page: {
  empty: EmptyNotice
  onRetry: () => void
  /** Of the read of the rows. */
  rows: RowsState
  /** That read failed and left rows missing, which its state hides while older rows still show. */
  rowsFailed: boolean
  /** Of the read of the list's routes. */
  state: RowsState
}): ContentNoticeProps | undefined {
  const { empty, onRetry, rows, rowsFailed, state } = page
  // Placeholders for rows that cannot be read would never fill.
  const unread = rowsFailed ? 'failed' : rows
  const why = state === 'rows' && (unread === 'failed' || unread === 'notDownloaded') ? unread : state
  if (why === 'loading' || why === 'rows') return undefined
  return why === 'empty' ? empty : readNotice(why, onRetry)
}
