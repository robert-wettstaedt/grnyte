import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { spotAt, type Edited } from '../../../forms/edit/edited'
import { awaitsServer } from '../../../forms/row/serverCopy'

export type BlockRow = Pick<Edited, 'description' | 'name'> & {
  areaFk: number
  estimated: null | number
  geolocationFk: null | number
  id: string
  lat: null | number
  long: null | number
  nid: number
  pending: null | number
  regionFk: number
}

const ofLocation = (column: 'estimated' | 'lat' | 'long') =>
  `(select ${column} from geolocations where geolocations.nid = blocks.geolocation_fk) as ${column}`

/** A block without a name reads as an empty one: its number is not its name. */
export function blockQuery(key: string): [sql: string, parameters: unknown[]] {
  const [where, value] = rowWhere(key)
  const sql = `select id, nid, pending, coalesce(name, '') as name, coalesce(description, '') as description,
    area_fk as areaFk, region_fk as regionFk, geolocation_fk as geolocationFk,
    ${ofLocation('lat')}, ${ofLocation('long')}, ${ofLocation('estimated')} from blocks where ${where}`
  return [sql, [value]]
}

/** The block's location. `undefined` while the block names one that is not on the device. */
export const pinOf = ({ estimated, geolocationFk, lat, long }: BlockRow) =>
  geolocationFk == null ? null : lat == null || long == null ? undefined : spotAt(lat, long, estimated === 1)

/** What the form edits of the row. */
export const valuesOf = (row: BlockRow): Edited => ({
  description: row.description,
  name: row.name,
  pin: pinOf(row),
})

export const blockRow = (db: AbstractPowerSyncDatabase, key: string) => db.getOptional<BlockRow>(...blockQuery(key))

/** The block from the device, by its number or uuid. `undefined`: a better copy is on its way. */
export async function readEditedBlock(db: AbstractPowerSyncDatabase, key: string, online: boolean) {
  const row = await blockRow(db, key)
  return row != null && (await awaitsServer(db, 'blocks', row, online)) ? undefined : row
}

/** As `readEditedBlock`, for the map alone: a location that is not on the device is still on its way too. */
export async function readLocatedBlock(db: AbstractPowerSyncDatabase, key: string, online: boolean) {
  const row = await readEditedBlock(db, key, online)
  return row != null && pinOf(row) === undefined ? undefined : row
}
