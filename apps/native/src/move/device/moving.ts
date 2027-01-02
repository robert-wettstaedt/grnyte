import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { awaitsServer } from '../../forms/row/serverCopy'
import { displayName } from '../../sync/refusal'
import type { Moving } from '../rules'

interface Row {
  id: string
  name: null | string
  nid: number
  order: null | number
  parentId: null | number
  pending: null | number
  regionFk: number
}

const TABLES = {
  area: { order: 'null', parent: 'parent_fk', table: 'areas' },
  block: { order: '"order"', parent: 'area_fk', table: 'blocks' },
  route: { order: 'null', parent: 'block_fk', table: 'routes' },
} as const

const reader =
  (kind: Moving['kind']) =>
  async (db: AbstractPowerSyncDatabase, key: string, online: boolean): Promise<Moving | null | undefined> => {
    const { order: orderColumn, parent, table } = TABLES[kind]
    const [where, value] = rowWhere(key)
    const row = await db.getOptional<Row>(
      `select id, nid, pending, name, region_fk as regionFk, ${orderColumn} as "order", ${parent} as parentId
       from ${table} where ${where}`,
      [value],
    )
    if (row == null) return null
    if (await awaitsServer(db, table, row, online)) return undefined
    const { name, nid, order, parentId, regionFk } = row
    return { id: nid, kind, name: displayName(name, order), parentId, regionFk }
  }

/** What moves, by its number or uuid. `undefined`: a refused move still shows here, and the server's copy is on its way. */
export const READ_MOVING = { area: reader('area'), block: reader('block'), route: reader('route') }
