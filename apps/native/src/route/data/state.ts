import type { MissingState } from '../../pages/missingNotice'
import { missing, type Read } from '../../sync/read/missing'

/** What a route's page shows. It waits for the topos too: they stand above the rest, which would move down for them. */
export function pageState(page: {
  offline: boolean
  route: unknown
  routeRead: Read
  /** The guidebook has arrived. */
  synced: boolean
  toposRead: Read
}): 'ready' | MissingState {
  if (page.route != null) return page.toposRead.answered || page.toposRead.failed ? 'ready' : 'loading'
  const why = missing({ ...page.routeRead, offline: page.offline, synced: page.synced })
  return why === 'gone' ? 'notFound' : why
}
