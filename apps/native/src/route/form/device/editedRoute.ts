import { readTags } from '@grnyte/shared/entities/membership/region/tags'
import { ROUTE_FIRST_ASCENTS, ROUTE_TAGS } from '@grnyte/shared/powersync/cardTree'
import { json } from '@grnyte/shared/powersync/rows'
import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { awaitsServer } from '../../../forms/row/serverCopy'
import { storedSetting } from '../../../map/layers/region/regions'
import type { RouteValues } from './values'

export interface EditedRoute {
  blockFk: number
  id: string
  nid: number
  pending: null | number
  regionFk: number
  /** What the region offers. */
  regionTags: string[]
  values: RouteValues
}

/** The lists and the settings are JSON. */
export type EditedRouteRow = Omit<EditedRoute, 'regionTags' | 'values'> &
  Omit<RouteValues, 'firstAscensionists' | 'tags'> & { firstAscents: string; settings: null | string; tags: string }

/** The route from the device, by its number or uuid. `undefined`: a better copy is on its way. */
export async function readEditedRoute(db: AbstractPowerSyncDatabase, key: string, online: boolean) {
  const row = await routeRow(db, key)
  if (row == null) return null
  return (await awaitsServer(db, 'routes', row, online)) ? undefined : toEditedRoute(row)
}

/** The route's row on the device, by its number or uuid. */
export const routeRow = (db: AbstractPowerSyncDatabase, key: string) =>
  db.getOptional<EditedRouteRow>(...routeQuery(key))

/** In one statement: lists of another moment would read as changed by the form. */
export function routeQuery(key: string): [sql: string, parameters: unknown[]] {
  const [where, value] = rowWhere(key)
  const sql = `select id, nid, pending, coalesce(name, '') as name, coalesce(description, '') as description,
    grade_fk as gradeFk, rating, first_ascent_year as firstAscentYear, block_fk as blockFk, region_fk as regionFk,
    ${ROUTE_TAGS} as tags, ${ROUTE_FIRST_ASCENTS} as firstAscents,
    (select settings from regions where nid = r.region_fk) as settings
    from routes r where ${where}`
  return [sql, [value]]
}

export function toEditedRoute(row: EditedRouteRow): EditedRoute {
  const { blockFk, id, nid, pending, regionFk } = row
  const { description, firstAscentYear, gradeFk, name, rating } = row
  const firstAscents =
    json<{ firstAscensionist: null | RouteValues['firstAscensionists'][number] }[]>(row.firstAscents) ?? []
  return {
    blockFk,
    id,
    nid,
    pending,
    regionFk,
    regionTags: readTags(storedSetting(row.settings, 'tags')).tags,
    values: {
      description,
      firstAscensionists: firstAscents.flatMap(({ firstAscensionist }) => firstAscensionist ?? []),
      firstAscentYear,
      gradeFk,
      name,
      rating,
      tags: (json<{ tagFk: string }[]>(row.tags) ?? []).map(({ tagFk }) => tagFk),
    },
  }
}
