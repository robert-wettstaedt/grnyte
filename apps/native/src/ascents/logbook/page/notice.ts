import { m } from '../../../paraglide/messages'
import type { RowsState } from '../../../sync/read/missing'
import type { ContentNoticeProps } from '../../../ui/notice/props'
import { readNotice } from '../../../ui/notice/readNotice'

/** What stands in for the person's own ascents, and nothing while there are some or may be. */
export function noticeOf(
  state: RowsState,
  { onExplore, onRetry }: { onExplore: () => void; onRetry: () => void },
): ContentNoticeProps | undefined {
  if (state === 'loading' || state === 'rows') return undefined
  if (state !== 'empty') return readNotice(state, onRetry)
  return {
    action: { label: m.tab_explore(), onPress: onExplore },
    description: m.profile_firstAscentNudgeBody(),
    icon: 'mountain',
    title: m.profile_firstAscentNudge(),
  }
}
