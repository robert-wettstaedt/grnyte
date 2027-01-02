import type { Crumb } from '../../picker/item'
import type { RegionPlace } from '../../picker/region/places'
import { displayName } from '../../sync/refusal'

export const REGION_ROUTES_SQL = 'select id, nid, name, block_fk as block from routes where region_fk = ?1'

export interface RegionRoute {
  /** The areas and the block it lies in, the outermost first. */
  above: Crumb[]
  id: number
  name: string
  /** The sector of its block. */
  sectorId: null | number
  uuid: string
}

export interface RegionRouteRow {
  block: number
  id: string
  name: null | string
  nid: number
}

export function regionRoutes(rows: readonly RegionRouteRow[], places: readonly RegionPlace[]): RegionRoute[] {
  const blocks = new Map(places.filter(({ kind }) => kind === 'block').map((block) => [block.id, block]))
  return rows.map(({ block: blockId, id, name, nid }) => {
    const block = blocks.get(blockId)
    return {
      above: block ? [...block.above, { id: block.id, kind: block.kind, label: block.name }] : [],
      id: nid,
      name: displayName(name),
      sectorId: block?.parentId ?? null,
      uuid: id,
    }
  })
}
