import { m } from '../../../paraglide/messages'
import type { RowsState } from '../../../sync/read/missing'
import type { ContentNoticeProps } from '../../../ui/notice/props'
import { readNotice } from '../../../ui/notice/readNotice'

/** What stands in for a climber's ascents, and nothing while there are some or may be. `onExplore`: they are the reader's own. */
export function noticeOf(
  state: RowsState,
  { onExplore, onRetry }: { onExplore?: () => void; onRetry: () => void },
): ContentNoticeProps | undefined {
  if (state === 'loading' || state === 'rows') return undefined
  if (state === 'failed') return { ...readNotice(state, onRetry), title: m.profile_sessionsFailed() }
  if (state !== 'empty') return readNotice(state, onRetry)
  if (onExplore == null) return { description: m.profile_noAscents(), icon: 'mountain' }
  return {
    action: { label: m.tab_explore(), onPress: onExplore },
    description: m.profile_firstAscentNudgeBody(),
    icon: 'mountain',
    title: m.profile_firstAscentNudge(),
  }
}
