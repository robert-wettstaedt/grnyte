import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { awaitsServer } from '../../../forms/row/serverCopy'

export interface EditedArea {
  description: string
  name: string
  regionFk: number
  type: 'area' | 'sector' | null
}

type Row = EditedArea & { id: string; nid: number; parentFk: null | number; pending: null | number }

/** The area as it is on the device now, whether or not a newer copy is on its way. */
export function areaRow(db: AbstractPowerSyncDatabase, key: string): Promise<null | Row> {
  const [where, value] = rowWhere(key)
  return db.getOptional<Row>(
    `select id, nid, pending, coalesce(name, '') as name, coalesce(description, '') as description,
      parent_fk as parentFk, region_fk as regionFk, type from areas where ${where}`,
    [value],
  )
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
