import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Edited } from '../../../forms/edit/edited'
import { awaitsServer } from '../../../forms/row/serverCopy'

type AreaRow = Pick<Edited, 'description' | 'name'> & {
  id: string
  nid: number
  parentFk: null | number
  pending: null | number
  regionFk: number
  type: 'area' | 'sector' | null
}

export function areaQuery(key: string): [sql: string, parameters: unknown[]] {
  const [where, value] = rowWhere(key)
  const sql = `select id, nid, pending, coalesce(name, '') as name, coalesce(description, '') as description,
    parent_fk as parentFk, region_fk as regionFk, type from areas where ${where}`
  return [sql, [value]]
}

export const areaRow = (db: AbstractPowerSyncDatabase, key: string) => {
  const [sql, parameters] = areaQuery(key)
  return db.getOptional<AreaRow>(sql, parameters)
}

/** The area from the device, by its number or uuid. `undefined`: a better copy is on its way. */
export async function readEditedArea(db: AbstractPowerSyncDatabase, key: string, online: boolean) {
  const row = await areaRow(db, key)
  return row != null && (await awaitsServer(db, 'areas', row, online)) ? undefined : row
}
