import { nameCollator } from '@grnyte/shared/i18n/collator'
import { json } from '@grnyte/shared/powersync/rows'
import { displayName } from '../../../sync/refusal'
import { KIND_RANK, type KindName } from '../../../ui/kind/kind'

/** A place whose description mentions the route. */
export interface Reference {
  id: number
  kind: KindName
  name: string
  /** What a block or a route lies in, once that has arrived. */
  within: string | undefined
}

export interface ReferenceRow {
  kind: KindName
  name: null | string
  nid: number
  /** Of a block. */
  order: null | number
  /** JSON, of a block or a route. */
  within: null | string
}

const mentions = 'deleted_at is null and instr(lower(description), ?1) > 0'

/** The areas, blocks and routes that mention a route. */
export const REFERENCES_SQL = `select nid, case type when 'sector' then 'sector' else 'area' end as kind, name, null as "order", null as within
    from areas where ${mentions}
  union all select nid, 'block', name, "order",
      (select json_object('name', a.name) from areas a where a.nid = b.area_fk)
    from blocks b where ${mentions}
  union all select nid, 'route', name, null,
      (select json_object('name', b.name, 'order', b."order") from blocks b where b.nid = r.block_fk)
    from routes r where ${mentions} and nid <> ?2`

/** The reference as descriptions hold it: the marks around it keep 42 apart from 421. */
export const referencesParameters = (routeId: number) => [`!routes:${routeId}!`, routeId]

/** Areas, then blocks, then routes, each by name. */
export function referencesOf(rows: readonly ReferenceRow[], locale: string): Reference[] {
  const names = nameCollator(locale)
  return rows
    .map(({ kind, name, nid, order, within }): Reference => {
      const place = json<{ name: null | string; order?: null | number }>(within)
      return {
        id: nid,
        kind,
        name: displayName(name, order),
        within: place ? displayName(place.name, place.order) : undefined,
      }
    })
    .sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind] || names.compare(a.name, b.name) || a.id - b.id)
}
