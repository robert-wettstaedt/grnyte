import { convertPathToPoints, type TopoPoint } from '@grnyte/shared/topo/path'

/** A block's topos in their order. */
export interface BlockTopos {
  block: string
  topos: Topo[]
}

export interface BlockToposRow {
  block: null | string
  /** JSON. */
  topos: string
}

export interface Topo {
  /** Of the stored photo, in pixels: the space legacy paths were drawn in. */
  height: number | undefined
  id: number
  lines: TopoLine[]
  /** `files.path` of the photo. */
  path: string
  width: number | undefined
}

export interface TopoLine {
  gradeFk: number | undefined
  /** Of the `topo_routes` row. */
  id: number
  name: string
  points: TopoPoint[]
  routeId: number
  topType: 'top' | 'topout'
}

interface StoredTopo {
  height: null | number
  id: number
  lines: { gradeFk: null | number; id: number; name: null | string; path: string; routeId: number; topType: string }[]
  path: string
  width: null | number
}

// Subqueries: through PowerSync's views a join would scan. A line of a deleted route is left out, as on the web.
const LINES = `(select json_group_array(json_object('id', tr.nid, 'path', tr.path, 'topType', tr.top_type,
      'routeId', tr.route_fk,
      'name', (select r.name from routes r where r.nid = tr.route_fk),
      'gradeFk', (select r.user_grade_fk from routes r where r.nid = tr.route_fk)) order by tr.nid)
    from topo_routes tr
    where tr.topo_fk = t.nid and tr.path is not null
      and exists (select 1 from routes r where r.nid = tr.route_fk and r.block_fk = b.nid and r.deleted_at is null))`

/** `word` names a block without a name, with its place among its area's: "Block 3", as the map does. */
export const blockToposQuery = (blockId: number, word: string) => ({
  parameters: [blockId, word],
  sql: `select coalesce(nullif(b.name, ''), ?2 || ' ' || (coalesce(b."order", 0) + 1)) as block,
    (select json_group_array(json_object('id', t.nid,
        'path', (select f.path from files f where f.id = t.file_fk),
        'width', (select f.width from files f where f.id = t.file_fk),
        'height', (select f.height from files f where f.id = t.file_fk),
        'lines', json(${LINES})) order by t."order", t.nid)
      from topos t where t.block_fk = b.nid
        and exists (select 1 from files f where f.id = t.file_fk and f.path is not null)) as topos
    from blocks b where b.nid = ?1`,
})

/** `undefined` for a block that is not on the device. */
export function blockToposOf(row: BlockToposRow | null | undefined): BlockTopos | undefined {
  if (row == null) return undefined
  const stored = JSON.parse(row.topos) as StoredTopo[]
  return {
    block: row.block ?? '',
    topos: stored.map(({ height, id, lines, path, width }) => ({
      height: height ?? undefined,
      id,
      lines: lines
        .map((line) => ({
          gradeFk: line.gradeFk ?? undefined,
          id: line.id,
          name: line.name ?? '',
          points: convertPathToPoints(line.path),
          routeId: line.routeId,
          topType: line.topType === 'topout' ? ('topout' as const) : ('top' as const),
        }))
        // A path that cannot be read is no line.
        .filter((line) => line.points.length > 0),
      path,
      width: width ?? undefined,
    })),
  }
}

/**
 * As the viewer takes it: `undefined` while the topo may still come, `null` for a block that is not there once the
 * device has settled. Topos sync after their block, so the block alone does not tell.
 */
export function foundOf(row: BlockToposRow | undefined, topoId: number, settled: boolean) {
  const found = blockToposOf(row)
  if (settled) return found ?? null
  return found?.topos.some(({ id }) => id === topoId) ? found : undefined
}
