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
const GONE = { ascent: m.ascents_notFound, route: m.routes_notFound }

/** What stands in for the rows, and nothing while there are some or may be. */
export function noticeOf(page: {
  filter: TypeFilter
  onRetry: () => void
  onShowAll: () => void
  /** The route has ascents, of whatever type. */
  others: boolean
  state: ListState
  /** What the page is about. */
  what: keyof typeof GONE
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
    case 'failed':
      return {
        action: { label: m.common_retry(), onPress: page.onRetry },
        description: m.error_generic_body(),
        icon: 'alert-triangle',
        title: m.error_generic_title(),
      }
    case 'notDownloaded':
      return {
        description: m.error_notDownloaded_body(),
        icon: 'no-signal',
        title: m.error_notDownloaded_title(),
      }
    case 'notFound':
      return { description: m.error_gone_body(), icon: 'map-pin-x', title: GONE[page.what]() }
    default:
      return undefined
  }
}
