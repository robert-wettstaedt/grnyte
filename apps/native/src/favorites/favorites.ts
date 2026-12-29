import type { FavoriteEntityType } from '@grnyte/shared/entities/logbook/favorite/schema'
import { displayName } from '../sync/refusal'
import { blockTopoOf, topoIn, type RowTopo, type StoredPhoto } from '../topo/data/topoQuery'
import type { KindName } from '../ui/kind/kind'

export interface FavoriteArea extends FavoritePlace {
  kind: Extract<KindName, 'area' | 'sector'>
}

export interface FavoriteBlock extends FavoritePlace {
  /** Its first photo. `null`: it has none. `undefined`: it may still come. */
  topo: null | RowTopo | undefined
}

export interface FavoriteRecord {
  /** 1 if the guidebook had arrived when this was read. */
  arrived: number
  entityId: number
  entityType: FavoriteEntityType
  /** Of the favorite. */
  id: string
  /** JSON, `null` while what it points at is not on the device. */
  object: null | string
}

/** What a favorite points at, as `saveFavorite` takes it. */
export type FavoriteRef = Pick<FavoriteRecord, 'entityId' | 'entityType'>

export interface Favorites {
  /** Also those whose object is gone, which are in no list. */
  all: FavoriteRef[]
  areas: FavoriteArea[]
  blocks: FavoriteBlock[]
  /** Their ids, for `useRouteRows`. */
  routes: number[]
}

type Above = { name: null | string; parent: null | { name: null | string } }

interface FavoritePlace {
  id: number
  name: string
  /** What it lies in, up to two areas, the outer one first. */
  places: string[]
}

interface StoredArea {
  above: Above | null
  name: null | string
  type: null | string
}

interface StoredBlock {
  above: Above | null
  name: null | string
  order: null | number
  topo: null | StoredPhoto
}

// Nested selects for the reason `MAP_SQL` gives: through PowerSync's views a left join would scan.
const ABOVE = (area: string) => `json((select json_object('name', p.name,
        'parent', json((select json_object('name', pp.name) from areas pp where pp.nid = p.parent_fk)))
      from areas p where p.nid = ${area}))`

/** Every favorite of the account ?1, the newest first. ?2 is whether the guidebook has arrived, given back with each: at
 *  that moment a watch still holds the older records, which say nothing about a missing photo. */
export const FAVORITES_SQL = `select f.id, ?2 as arrived, coalesce(f.route_fk, f.block_fk, f.area_fk) as entityId,
    case when f.route_fk is not null then 'route' when f.block_fk is not null then 'block' else 'area' end as entityType,
    coalesce(
      (select '{}' from routes r where r.nid = f.route_fk),
      (select json_object('name', b.name, 'order', b."order", 'above', ${ABOVE('b.area_fk')}, 'topo', json(${topoIn('b.nid')}))
        from blocks b where b.nid = f.block_fk),
      (select json_object('name', a.name, 'type', a.type, 'above', ${ABOVE('a.parent_fk')})
        from areas a where a.nid = f.area_fk)) as object
  from favorites f where f.auth_user_fk = ?1
  order by f.created_at desc, f.nid desc`

export function favoritesOf(records: readonly FavoriteRecord[]): Favorites {
  const favorites: Favorites = { all: [], areas: [], blocks: [], routes: [] }
  for (const { arrived, entityId: id, entityType, object } of records) {
    favorites.all.push({ entityId: id, entityType })
    if (object == null) continue
    if (entityType === 'route') favorites.routes.push(id)
    else if (entityType === 'block') favorites.blocks.push(blockOf(id, object, arrived === 1))
    else favorites.areas.push(areaOf(id, object))
  }
  return favorites
}

function areaOf(id: number, object: string): FavoriteArea {
  const { above, name, type } = JSON.parse(object) as StoredArea
  return { id, kind: type === 'sector' ? 'sector' : 'area', name: displayName(name), places: placesOf(above) }
}

function blockOf(id: number, object: string, arrived: boolean): FavoriteBlock {
  const { above, name, order, topo } = JSON.parse(object) as StoredBlock
  return {
    id,
    name: displayName(name, order),
    places: placesOf(above),
    topo: blockTopoOf(topo) ?? (arrived ? null : undefined),
  }
}

const placesOf = (above: Above | null): string[] =>
  above == null ? [] : [...(above.parent == null ? [] : [displayName(above.parent.name)]), displayName(above.name)]
