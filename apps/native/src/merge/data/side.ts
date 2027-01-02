import type { MergeKind, MergeSide } from '@grnyte/shared/entities/guidebook/merge/sides'
import { canDeleteCreatedRow, type RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import { rowWhere } from '@grnyte/shared/queue/queue'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { ANSWER_WAIT_MS } from '../../forms/actions/saveQueued'
import { awaitsServer } from '../../forms/row/serverCopy'
import { isOffline } from '../../sync/read/offline'
import { displayName } from '../../sync/refusal'
import { caughtUp } from '../../sync/write/caughtUp'

/** One side as the device holds it. */
export interface Side extends MergeSide {
  createdBy: null | number
  geolocation?: MergeSide['geolocation'] & { estimated: boolean }
}

interface Row {
  createdBy: null | number
  description: null | string
  estimated: null | number
  firstAscentYear: null | number
  geolocationFk: null | number
  gradeFk: null | number
  id: string
  lat: null | number
  long: null | number
  name: null | string
  nid: number
  order: null | number
  parentId: null | number
  parentName: null | string
  parentOrder: null | number
  pending: null | number
  rating: null | number
  regionFk: number
}

const COLUMNS: Record<MergeKind, string> = {
  areas: `s.parent_fk as parentId, (select name from areas where nid = s.parent_fk) as parentName`,
  blocks: `s.area_fk as parentId, (select name from areas where nid = s.area_fk) as parentName, s."order",
    s.geolocation_fk as geolocationFk, (select lat from geolocations where nid = s.geolocation_fk) as lat,
    (select long from geolocations where nid = s.geolocation_fk) as long,
    (select estimated from geolocations where nid = s.geolocation_fk) as estimated`,
  routes: `s.block_fk as parentId, (select name from blocks where nid = s.block_fk) as parentName,
    (select "order" from blocks where nid = s.block_fk) as parentOrder, s.grade_fk as gradeFk, s.rating,
    s.first_ascent_year as firstAscentYear`,
}

/** The rule of the menu's entry. */
export const mayMerge = (access: readonly RegionAccess[], row: Side, reader: number | undefined) =>
  canDeleteCreatedRow(access, reader, row)

/** Both sides as they are now. Right after a refusal one can be missing or still hold the refused value: then once more,
 *  when the server's copy is here or has taken too long. */
export async function readPair(
  db: AbstractPowerSyncDatabase,
  kind: MergeKind,
  { source, survivor }: { source: string; survivor: string },
): Promise<{ source: null | Side; survivor: null | Side }> {
  const online = !isOffline(db.currentStatus)
  const read = READ_SIDE[kind]
  const first = { source: await read(db, source, online), survivor: await read(db, survivor, online) }
  if (first.source && first.survivor) return { source: first.source, survivor: first.survivor }
  if (online) await caughtUp(db, ANSWER_WAIT_MS)
  return { source: (await read(db, source, false)) ?? null, survivor: (await read(db, survivor, false)) ?? null }
}

const reader =
  (kind: MergeKind) =>
  async (db: AbstractPowerSyncDatabase, key: string, online: boolean): Promise<null | Side | undefined> => {
    const [where, value] = rowWhere(key)
    const row = await db.getOptional<Row>(
      `select s.id, s.nid, s.pending, s.name, s.description, s.created_by as createdBy, s.region_fk as regionFk,
        ${COLUMNS[kind]} from (select * from ${kind} where ${where}) s`,
      [value],
    )
    if (row == null) return null
    return (await awaitsServer(db, kind, row, online)) ? undefined : toSide(kind, row)
  }

/** One side by its number or uuid. `undefined`: it still holds a refused value, and the server's copy is on its way. */
export const READ_SIDE = { areas: reader('areas'), blocks: reader('blocks'), routes: reader('routes') }

function toSide(kind: MergeKind, row: Row): Side {
  const { createdBy, description, id, lat, long, name, nid, order, parentId, parentName, parentOrder, regionFk } = row
  return {
    createdBy,
    crumbs: parentId == null ? [] : [displayName(parentName, parentOrder)],
    fields: { description, name, ...OWN[kind](row) },
    geolocation:
      row.geolocationFk == null || lat == null || long == null
        ? undefined
        : { estimated: row.estimated === 1, id: row.geolocationFk, lat, long },
    id: nid,
    name: displayName(name, order),
    parentId,
    regionFk,
    uuid: id,
  }
}

/** The set grade, never the climbers' one, and no rating as null rather than 0 stars. As the PWA's `sides.ts`. */
const OWN: Record<MergeKind, (row: Row) => Record<string, unknown>> = {
  areas: () => ({}),
  blocks: ({ geolocationFk }) => ({ geolocationFk }),
  routes: ({ firstAscentYear, gradeFk, rating }) => ({
    firstAscentYear,
    gradeFk,
    rating: rating === 0 ? null : rating,
  }),
}
