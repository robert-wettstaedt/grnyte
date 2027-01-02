import { bestTopo } from '@grnyte/shared/topo/best'
import type { LogbookAscent } from '../../ascents/logbook/ascent'
import { PLACES_SQL, placesOf } from '../../ascents/logbook/logbook'
import { displayName } from '../../sync/refusal'
import { toposIn, toposOf, type RowTopo } from '../../topo/data/topoQuery'

export interface RouteRecord {
  /** 1 if the guidebook had arrived when this was read. */
  arrived: number
  /** JSON, `null` while it is not on the device. */
  block: null | string
  grade: null | number
  id: number
  name: null | string
  rating: null | number
  /** JSON, the block's photos with this route's lines. */
  topos: null | string
}

/** A route as a row of a list shows it. */
export type RouteRow = LogbookAscent['route'] & {
  /** The photo its page shows, with its line. `null`: drawn on none. `undefined`: it may still come. */
  topo: null | RowTopo | undefined
}

/** The routes of the ids ?1, a JSON array. ?2 is whether the guidebook has arrived, given back with each: at that moment
 *  a watch still holds the older records, which say nothing about a missing photo. */
export const ROUTE_ROWS_SQL = `select r.nid as id, r.name, r.user_grade_fk as grade, r.user_rating as rating, ?2 as arrived,
    ${PLACES_SQL} as block,
    ${toposIn('r.block_fk', 'r.nid')} as topos
  from json_each(?1) j join routes r on r.nid = j.value`

/** In the order of the ids. A watch holds the records of the list before while it reads the next one: they are left out. */
export function routeRowsOf(ids: readonly number[], records: readonly RouteRecord[]): RouteRow[] {
  const byId = new Map(records.map((record) => [record.id, record]))
  return ids.flatMap((id) => {
    const record = byId.get(id)
    if (record == null) return []
    return {
      gradeFk: record.grade ?? undefined,
      id,
      name: displayName(record.name),
      places: placesOf(record.block),
      rating: record.rating ?? undefined,
      topo: bestTopo(toposOf(record.topos), id) ?? (record.arrived === 1 ? null : undefined),
    }
  })
}

/** Where a route lies, as one line. Every route lies in a block: without one, it is on its way. */
export const placeOf = (route: Pick<RouteRow, 'places'>) => route.places.join(', ') || null
