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
  async (
    db: AbstractPowerSyncDatabase,
    key: string,
    online: boolean,
    again = false,
  ): Promise<Moving | null | undefined> => {
    const { order: orderColumn, parent, table } = TABLES[kind]
    const rows: Row[] = []
    // One by one: the order of the key is the order of their list, which several blocks keep.
    for (const part of key.split(',')) {
      const [where, value] = rowWhere(part)
      const row = await db.getOptional<Row>(
        `select id, nid, pending, name, region_fk as regionFk, ${orderColumn} as "order", ${parent} as parentId
         from ${table} where ${where}`,
        [value],
      )
      if (row) rows.push(row)
    }
    const [first] = rows
    if (first == null) return null
    for (const row of rows) if (await awaitsServer(db, table, row, online)) return undefined
    // Several of one list: a link that names rows of two parents moves none. Read again before the save, one that went
    // elsewhere meanwhile moves with the others, as a single one does.
    if (!again && rows.some((row) => row.parentId !== first.parentId || row.regionFk !== first.regionFk)) return null
    return {
      ids: rows.map(({ nid }) => nid),
      kind,
      name: rows.length === 1 ? displayName(first.name, first.order) : undefined,
      parentId: first.parentId,
      regionFk: first.regionFk,
      uuids: rows.map(({ id }) => id),
    }
  }

/** What moves, by its number or uuid, or several of them with commas between: those that are there. `undefined`: a refused move still shows here, and the server's copy is on its way. */
export const READ_MOVING = { area: reader('area'), block: reader('block'), route: reader('route') }
