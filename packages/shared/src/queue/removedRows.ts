import type { AbstractPowerSyncDatabase } from '@powersync/common'
import type { RowTable } from '#queue/keys'

/** A deleted row as `removed_rows` keeps it, with those its delete took. */
export type Stashed = { row: Record<string, unknown>; table: RowTable }

/** SQL for the uuid of the deleted `table` row numbered `nid` (a column). */
export const removedUuidSql = (table: RowTable, nid: string) =>
  `select e.value ->> '$.row.uuid' from removed_rows d, json_each(d.rows, '$.rows') e
   where e.value ->> '$.table' = '${table}' and e.value ->> '$.row.nid' = ${nid}`

/** Whether one of `left` (areas or blocks) is deleted area or block `uuid` or was under it, and the device holds no row
 *  under it any more: one brought back alone and not moved out goes with it. */
export async function isEmptiedBy(db: Pick<AbstractPowerSyncDatabase, 'getOptional'>, uuid: string, left: unknown[]) {
  if (left.length === 0) return false
  const found = await db.getOptional(
    `with recursive
       places(uuid, nid, parent, area) as materialized (
         select uuid, nid, parent_fk, 1 from areas
         union all select uuid, nid, area_fk, 0 from blocks
         union all select e.value ->> '$.row.uuid', e.value ->> '$.row.nid',
             e.value ->> iif(e.value ->> '$.table' = 'areas', '$.row.parent_fk', '$.row.area_fk'),
             e.value ->> '$.table' = 'areas'
           from removed_rows d, json_each(d.rows, '$.rows') e where e.value ->> '$.table' in ('areas', 'blocks')),
       under(uuid, nid, area) as (
         select uuid, nid, area from places where uuid = ?
         union select p.uuid, p.nid, p.area from under u join places p on u.area and p.parent = u.nid)
     select 1 where exists (select 1 from under where uuid in (${left.map(() => '?').join(', ')}))
       and not exists (select 1 from areas where parent_fk in (select nid from under where area))
       and not exists (select 1 from blocks where area_fk in (select nid from under where area))
       and not exists (select 1 from routes where block_fk in (select nid from under where not area))`,
    [uuid, ...left],
  )
  return found != null
}
