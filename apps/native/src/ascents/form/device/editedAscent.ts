import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { awaitsServer } from '../../../forms/row/serverCopy'
import { isType } from '../../ascent'
import type { AscentType } from '../../types'

/** What the form edits, by the server's names, which a conflict uses. `null` for nothing. A type, as `useConflicts` needs. */
export type AscentEdit = {
  dateTime: string
  gradeFk: null | number
  notes: string
  /** 0, as older ascents may have it, is none too. */
  rating: null | number
  type: AscentType
}

export interface EditedAscent {
  createdBy: number
  id: string
  nid: number
  pending: null | number
  regionFk: number
  /** Negative while the route itself waits to upload. */
  routeFk: number
  values: AscentEdit
}

type EditedAscentRow = Omit<AscentEdit, 'type'> & Omit<EditedAscent, 'values'> & { type: string }

/** The ascent's row on the device, by its number or uuid. */
export function ascentRow(db: AbstractPowerSyncDatabase, key: string) {
  const [where, value] = rowWhere(key)
  return db.getOptional<EditedAscentRow>(
    `select id, nid, pending, created_by as createdBy, region_fk as regionFk, route_fk as routeFk,
      date_time as dateTime, grade_fk as gradeFk, coalesce(notes, '') as notes, rating, type
      from ascents where ${where}`,
    [value],
  )
}

/** The ascent from the device, by its number or uuid. `undefined`: a better copy is on its way. */
export async function readEditedAscent(db: AbstractPowerSyncDatabase, key: string, online: boolean) {
  const row = await ascentRow(db, key)
  if (row == null) return null
  return (await awaitsServer(db, 'ascents', row, online)) ? undefined : toEditedAscent(row)
}

function toEditedAscent({ dateTime, gradeFk, notes, rating, type, ...ascent }: EditedAscentRow): EditedAscent {
  // As in the rows: a type a later version adds reads as a try.
  return { ...ascent, values: { dateTime, gradeFk, notes, rating, type: isType(type) ? type : 'attempt' } }
}
