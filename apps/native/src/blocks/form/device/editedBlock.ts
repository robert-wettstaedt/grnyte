import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { Edited } from '../../../forms/edit/edited'
import { awaitsServer } from '../../../forms/row/serverCopy'

type BlockRow = Edited & { areaFk: number; id: string; nid: number; pending: null | number; regionFk: number }

/** A block without a name reads as an empty one: its number is not its name. */
export function blockQuery(key: string): [sql: string, parameters: unknown[]] {
  const [where, value] = rowWhere(key)
  const sql = `select id, nid, pending, coalesce(name, '') as name, coalesce(description, '') as description,
    area_fk as areaFk, region_fk as regionFk from blocks where ${where}`
  return [sql, [value]]
}

export const blockRow = (db: AbstractPowerSyncDatabase, key: string) => db.getOptional<BlockRow>(...blockQuery(key))

/** The block from the device, by its number or uuid. `undefined`: a better copy is on its way. */
export async function readEditedBlock(db: AbstractPowerSyncDatabase, key: string, online: boolean) {
  const row = await blockRow(db, key)
  return row != null && (await awaitsServer(db, 'blocks', row, online)) ? undefined : row
}
