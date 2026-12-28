import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Edited } from '../../../forms/edit/edited'
import { awaitsServer } from '../../../forms/row/serverCopy'

type AreaRow = EditedArea & { id: string; nid: number; parentFk: null | number; pending: null | number }

type EditedArea = Edited & { regionFk: number; type: 'area' | 'sector' | null }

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
export async function readEditedArea(
  db: AbstractPowerSyncDatabase,
  key: string,
  online: boolean,
): Promise<EditedArea | null | undefined> {
  const row = await areaRow(db, key)
  if (row == null) return null
  if (await awaitsServer(db, 'areas', row, online)) return undefined
  const { description, name, regionFk, type } = row
  return { description, name, regionFk, type }
}
