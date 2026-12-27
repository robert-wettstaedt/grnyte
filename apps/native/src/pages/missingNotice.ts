import { m } from '../paraglide/messages'
import type { ContentNoticeProps } from '../ui/notice/props'
import { readNotice } from '../ui/notice/readNotice'

export type MissingState = 'failed' | 'loading' | 'notDownloaded' | 'notFound'

const GONE = { ascent: m.ascents_notFound, route: m.routes_notFound }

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
      return { description: m.error_gone_body(), icon: 'map-pin-x', title: GONE[page.what]() }
    default:
      return undefined
  }
}
