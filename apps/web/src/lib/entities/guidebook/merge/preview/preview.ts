import type { MergePreview } from '../model/dto'
import type { MergeKind } from '../model/sides'

type Reader = { getAll<T>(sql: string, params?: unknown[]): Promise<T[]> }

/** What a merge would carry to the survivor, counted on the device as `preview.server.ts` counts it on the
 *  server (`preview.device.server.test.ts` holds the two together). Ids are device ids. */
export async function devicePreview(
  db: Reader,
  { kind, sourceId, survivorId }: { kind: MergeKind; sourceId: number; survivorId: number },
): Promise<MergePreview> {
  // The blocks and routes the merge carries: under the source area, the source block itself, or the route alone.
  const ownBlocks =
    kind === 'routes'
      ? 'select null as nid where 0'
      : kind === 'blocks'
        ? 'select ?1 as nid'
        : `select nid from blocks where deleted_at is null and area_fk in (
             with recursive sub(nid) as (select ?1 union all select a.nid from areas a join sub on a.parent_fk = sub.nid)
             select nid from sub)`
  const carried =
    kind === 'routes'
      ? 'select ?1 as nid'
      : 'select nid from routes where deleted_at is null and block_fk in (select nid from own_blocks)'
  const [row] = await db.getAll<MergePreview>(
    `with own_blocks as (${ownBlocks}), carried as (${carried})
     select
       (select count(*) from ascents where route_fk in (select nid from carried) and deleted_at is null) as ascents,
       (select count(*) from files f where (route_fk in (select nid from carried) or block_fk in (select nid from own_blocks)
         or (?3 = 'areas' and area_fk = ?1))
         and not exists (select 1 from topos t where t.file_fk = f.id)) as photos,
       (select count(*) from topos where block_fk in (select nid from own_blocks)) as topos,
       (case ?3
         when 'blocks' then (select count(*) from carried)
         when 'areas' then (select count(*) from areas where parent_fk = ?1 and deleted_at is null)
           + (select count(*) from blocks where area_fk = ?1 and deleted_at is null)
         else 0 end) as children,
       (case ?3 when 'routes' then (
         select count(*) from topo_routes tr join topos t on t.nid = tr.topo_fk
         where tr.route_fk = ?1 and t.block_fk is not (select block_fk from routes where nid = ?2))
         else 0 end) as "topoLinesRemoved"`,
    [sourceId, survivorId, kind],
  )
  return row
}
