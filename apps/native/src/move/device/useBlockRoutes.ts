import { json } from '@grnyte/shared/powersync/rows'
import { orderRoutesByTopo } from '@grnyte/shared/topo/order'
import { detailsQuery, type DetailsRow } from '../../map/place/body/data/details'
import type { PickerItem } from '../../picker/item'
import { useRead } from '../../sync/read/useRead'
import { useSynced } from '../../sync/read/useSynced'
import { displayName } from '../../sync/refusal'
import { toposOf } from '../../topo/data/topoQuery'

/** What an opened block holds, left to right as its topos draw it. Without a block there is nothing to read. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its query and order have tests, checked on devices
export function useBlockRoutes(blockId: number | undefined) {
  const synced = useSynced('map')
  const { parameters, sql } = detailsQuery(blockId == null ? 'none-0' : `block-${blockId}`)
  const { answered, data, failed, retry } = useRead<DetailsRow>(sql, parameters, synced)
  const row = answered ? data[0] : undefined
  const routes = json<{ id: number; name: null | string }[]>(row?.routes) ?? []
  const items = orderRoutesByTopo(routes, toposOf(row?.topos)).map(({ id, name }): PickerItem => ({
    id,
    info: true,
    kind: 'route',
    title: displayName(name),
  }))
  return { failed: blockId != null && failed, items, retry, settled: blockId == null || (answered && synced) }
}
