import { m } from '../paraglide/messages'
import type { ContentNoticeProps } from '../ui/notice/props'
import { readNotice } from '../ui/notice/readNotice'

export type MissingState = 'failed' | 'loading' | 'notDownloaded' | 'notFound'

// The shared text speaks of "its region".
const WHY = {
  ascent: m.error_gone_body,
  region: m.regions_notFound_body,
  route: m.error_gone_body,
  user: m.profile_notFoundBody,
}
const GONE = {
  ascent: m.ascents_notFound,
  region: m.regions_notFound,
  route: m.routes_notFound,
  user: m.profile_notFound,
}

/** Why a page does not have what it is about, and nothing while that may still come. */
export function missingNotice(page: {
  onRetry: () => void
  state: MissingState
  /** What the page is about. */
  what: keyof typeof GONE
}): ContentNoticeProps | undefined {
  switch (page.state) {
    case 'failed':
    case 'notDownloaded':
      return readNotice(page.state, page.onRetry)
    case 'notFound':
      return {
        description: WHY[page.what](),
        icon: page.what === 'user' ? 'user' : 'map-pin-x',
        title: GONE[page.what](),
      }
    default:
      return undefined
  }
}
