import { missingNotice } from '../../pages/missingNotice'
import { m } from '../../paraglide/messages'
import type { ContentNoticeProps } from '../../ui/notice/props'
import type { ListState, TypeFilter } from '../list/filter'
import { ASCENT_TYPES } from '../types'

const NONE = {
  attempt: m.ascents_none_attempt,
  flash: m.ascents_none_flash,
  redpoint: m.ascents_none_redpoint,
  repeat: m.ascents_none_repeat,
}

/** What stands in for the rows, and nothing while there are some or may be. */
export function noticeOf(page: {
  filter: TypeFilter
  onRetry: () => void
  onShowAll: () => void
  /** The route has ascents, of whatever type. */
  others: boolean
  state: ListState
  /** What the page is about. */
  what: Parameters<typeof missingNotice>[0]['what']
}): ContentNoticeProps | undefined {
  switch (page.state) {
    case 'empty':
      return page.filter !== 'all' && page.others
        ? {
            action: { label: m.ascents_showAll(), onPress: page.onShowAll },
            description: m.ascents_none_typeBody(),
            icon: ASCENT_TYPES[page.filter].icon.name,
            title: NONE[page.filter](),
          }
        : { description: m.ascents_none_body(), icon: 'mountain', title: m.ascents_none_title() }
    case 'rows':
      return undefined
    default:
      return missingNotice({ onRetry: page.onRetry, state: page.state, what: page.what })
  }
}
