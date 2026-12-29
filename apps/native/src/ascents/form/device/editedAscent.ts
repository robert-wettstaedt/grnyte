import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { awaitsServer } from '../../../forms/row/serverCopy'
import { isType } from '../../ascent'
import type { AscentType } from '../../types'
import { readAscentRoute } from './ascentRoute'

/** What the form edits, by the server's names, which a conflict uses. `null` for nothing. A type, as `useConflicts` needs. */
export type AscentEdit = {
  dateTime: string
  gradeFk: null | number
  humidity: null | number
  notes: string
  /** 0, as older ascents may have it, is none too. */
  rating: null | number
  /** In whole degrees Celsius. */
  temperature: null | number
  type: AscentType
}

/** What the form holds before anything is read or entered. */
export const EMPTY: AscentEdit = {
  dateTime: '',
  gradeFk: null,
  humidity: null,
  notes: '',
  rating: null,
  temperature: null,
  type: 'attempt',
}

/** The fields of the form, by the server's names. */
export const FIELDS = Object.keys(EMPTY) as (keyof AscentEdit)[]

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

export type EditedAscentRow = Omit<AscentEdit, 'type'> & Omit<EditedAscent, 'values'> & { type: string }

/** The ascent's row on the device, by its number or uuid. */
export const ascentRow = (db: AbstractPowerSyncDatabase, key: string) =>
  db.getOptional<EditedAscentRow>(...ascentQuery(key))

export function ascentQuery(key: string): [sql: string, parameters: unknown[]] {
  const [where, value] = rowWhere(key)
  const sql = `select id, nid, pending, created_by as createdBy, region_fk as regionFk, route_fk as routeFk,
    date_time as dateTime, grade_fk as gradeFk, humidity, coalesce(notes, '') as notes, rating, temperature, type
    from ascents where ${where}`
  return [sql, [value]]
}

/** The ascent from the device with its route, by its number or uuid. `undefined`: a better copy is on its way. */
export async function readEditedAscent(db: AbstractPowerSyncDatabase, key: string, online: boolean) {
  const row = await ascentRow(db, key)
  if (row == null) return null
  if (await awaitsServer(db, 'ascents', row, online)) return undefined
  return { ...toEditedAscent(row), route: await readAscentRoute(db, String(row.routeFk)) }
}

export function toEditedAscent({
  dateTime,
  gradeFk,
  humidity,
  notes,
  rating,
  temperature,
  type,
  ...ascent
}: EditedAscentRow): EditedAscent {
  // As in the rows: a type a later version adds reads as a try.
  return {
    ...ascent,
    values: { dateTime, gradeFk, humidity, notes, rating, temperature, type: isType(type) ? type : 'attempt' },
  }
}
