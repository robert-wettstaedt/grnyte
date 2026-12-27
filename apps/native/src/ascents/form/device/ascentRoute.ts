import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'

/** The route an ascent is logged on. `id` is its uuid, which finds it before and after its upload. */
export interface AscentRoute {
  gradeFk: null | number
  id: string
  name: string
  rating: null | number
}

/** The route from the device, by its number or uuid. One that is there may be logged: only those sync. */
export function readAscentRoute(db: AbstractPowerSyncDatabase, key: string): Promise<AscentRoute | null> {
  const [where, value] = rowWhere(key)
  return db.getOptional<AscentRoute>(
    `select id, name, user_grade_fk as gradeFk, user_rating as rating from routes where ${where}`,
    [value],
  )
}
