import type { AscentDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { json } from '@grnyte/shared/powersync/rows'
import { displayName } from '../../sync/refusal'
import { ASCENT_COLUMNS, toAscent, type AscentRecord } from '../ascent'
import type { LogbookAscent } from './ascent'

export interface LogbookRecord extends AscentRecord {
  /** JSON, `null` while it is not on the device. */
  block: null | string
  route_grade_fk: null | number
  route_name: null | string
  route_nid: number
  route_rating: null | number
}

/** The block and the area of the route `r`, for {@link placesOf}. No `left join`, which would read all blocks again for each
 *  row: five seconds for 3,000 ascents. */
export const PLACES_SQL = `(select json_object('name', b.name, 'order', b."order",
        'area', (select ar.name from areas ar where ar.nid = b.area_fk))
      from blocks b where b.nid = r.block_fk)`

/** Every ascent of the account ?1 whose route is on the device. */
export const LOGBOOK_SQL = `select ${ASCENT_COLUMNS}, r.nid as route_nid, r.name as route_name,
    r.user_grade_fk as route_grade_fk, r.user_rating as route_rating,
    ${PLACES_SQL} as block
  from ascents a join users u on u.nid = a.created_by join routes r on r.nid = a.route_fk
  where u.auth_user_fk = ?1`

type Block = { area: null | string; name: null | string; order: number }

export const toLogbook = (records: readonly LogbookRecord[]): LogbookAscent[] =>
  records.map((record) => ({
    ...toAscent(record, true),
    route: {
      gradeFk: record.route_grade_fk ?? undefined,
      id: record.route_nid,
      name: displayName(record.route_name),
      places: placesOf(record.block),
      rating: record.route_rating ?? undefined,
    },
  }))

/** The area, then the block, as far as they are on the device. */
export function placesOf(text: null | string): string[] {
  const block = json<Block>(text)
  if (block == null) return []
  return [...(block.area == null ? [] : [displayName(block.area)]), displayName(block.name, block.order)]
}

/** The logbook as the shared counting rules take it: they know a route by its id. */
export const countedOf = (days: readonly AscentDay<LogbookAscent>[]) =>
  days.flatMap(({ ascents }) =>
    ascents.map(({ dateTime, route, type }) => ({ dateTime, routeFk: route.id, routeGradeFk: route.gradeFk, type })),
  )
