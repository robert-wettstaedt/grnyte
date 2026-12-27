import { bestTopo } from '@grnyte/shared/topo/best'
import { useStatus } from '@powersync/react'
import { m } from '../../paraglide/messages'
import { isOffline } from '../../sync/read/offline'
import { useRead } from '../../sync/read/useRead'
import { useSynced } from '../../sync/read/useSynced'
import { blockToposOf, blockToposQuery, type BlockToposRow } from '../../topo/data/topoQuery'
import { ROUTE_PAGE_SQL, siblingsOf, toRoutePage, type RoutePageRow } from './routePage'
import { pageState } from './state'

/** A route's page, live from the device. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function useRoutePage(id: number) {
  const status = useStatus()
  const synced = useSynced('guidebook')
  const routeRead = useRead<RoutePageRow>(ROUTE_PAGE_SQL, [`[${id}]`], synced)
  const route = toRoutePage(routeRead.data[0], m.common_block())
  // No block has the id -1: the route tells its own first.
  const { parameters, sql } = blockToposQuery(route?.block.id ?? -1, m.common_block())
  const toposRead = useRead<BlockToposRow>(sql, parameters, synced)
  const topos = toposRead.answered ? blockToposOf(toposRead.data[0])?.topos : undefined
  return {
    /** `null` once it is known to be drawn on none. */
    best: route && topos && (bestTopo(topos, route.id) ?? null),
    nav: siblingsOf(route, topos),
    retry: () => {
      routeRead.retry()
      toposRead.retry()
    },
    route,
    state: pageState({ offline: isOffline(status), route, routeRead, synced, toposRead }),
  }
}
