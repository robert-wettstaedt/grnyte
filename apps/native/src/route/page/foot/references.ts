import { nameCollator } from '@grnyte/shared/i18n/collator'
import { json } from '@grnyte/shared/powersync/rows'
import { bestTopo } from '@grnyte/shared/topo/best'
import { displayName } from '../../../sync/refusal'
import { blockTopoOf, topoIn, toposIn, toposOf, type RowTopo, type StoredPhoto } from '../../../topo/data/topoQuery'
import { KIND_RANK, type KindName } from '../../../ui/kind/kind'

/** A place whose description mentions the route or the area. */
export interface Reference {
  id: number
  kind: KindName
  name: string
  /** None for an area, a block without a photo and a route that is not drawn. */
  topo?: RowTopo
  /** What a block or a route lies in, once that has arrived. */
  within: string | undefined
}

export interface ReferenceRow {
  kind: KindName
  name: null | string
  nid: number
  /** Of a block. */
  order: null | number
  /** JSON, the first of a block. */
  topo: null | string
  /** JSON, of a route's block with that route's lines. */
  topos: null | string
  /** JSON, of a block or a route. */
  within: null | string
}

const mentions = 'deleted_at is null and instr(lower(description), ?1) > 0'

/** The areas, blocks and routes that mention a route or an area. */
export const REFERENCES_SQL = `select nid, case type when 'sector' then 'sector' else 'area' end as kind, name, null as "order", null as within,
      null as topo, null as topos
    from areas where ${mentions}
  union all select nid, 'block', name, "order",
      (select json_object('name', a.name) from areas a where a.nid = b.area_fk), ${topoIn('b.nid')}, null
    from blocks b where ${mentions}
  union all select nid, 'route', name, null,
      (select json_object('name', b.name, 'order', b."order") from blocks b where b.nid = r.block_fk), null,
      ${toposIn('r.block_fk', 'r.nid')}
    from routes r where ${mentions} and nid <> ?2`

/** What a page is about. */
export interface Subject {
  id: number
  type: 'areas' | 'routes'
}

/** The reference as descriptions hold it: the marks around it keep 42 apart from 421. A route leaves itself out, an
 *  area leaves out 0, which no route has: `null` would hide every route. */
export const referencesParameters = ({ id, type }: Subject) => [`!${type}:${id}!`, type === 'routes' ? id : 0]

/** Areas, then blocks, then routes, each by name. */
export function referencesOf(rows: readonly ReferenceRow[], locale: string): Reference[] {
  const names = nameCollator(locale)
  return rows
    .map(({ kind, name, nid, order, topo, topos, within }): Reference => {
      const place = json<{ name: null | string; order?: null | number }>(within)
      return {
        id: nid,
        kind,
        name: displayName(name, order),
        topo: kind === 'route' ? bestTopo(toposOf(topos), nid) : blockTopoOf(json<StoredPhoto>(topo)),
        within: place ? displayName(place.name, place.order) : undefined,
      }
    })
    .sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind] || names.compare(a.name, b.name) || a.id - b.id)
}
