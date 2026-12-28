import { json } from '@grnyte/shared/powersync/rows'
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

export interface Photo {
  /** Of the stored photo, in pixels: the space legacy paths were drawn in. */
  height: number | undefined
  /** `files.path` of the photo. */
  path: string
  width: number | undefined
}

/** What stands for a block or a route in its row, as `bestTopo` gives it for a route. A block has no line. */
export interface RowTopo {
  line?: TopoLine
  view: Photo
}

/** What {@link topoIn} gives, parsed. */
export interface StoredPhoto {
  height: null | number
  path: string
  width: null | number
}

export interface Topo extends Photo {
  id: number
  lines: TopoLine[]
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

interface StoredTopo extends StoredPhoto {
  id: number
  lines: { gradeFk: null | number; id: number; name: null | string; path: string; routeId: number; topType: string }[]
}

// Subqueries: through PowerSync's views a join would scan.
const PHOTO = `'path', (select f.path from files f where f.id = t.file_fk),
        'width', (select f.width from files f where f.id = t.file_fk),
        'height', (select f.height from files f where f.id = t.file_fk)`
const HAS_PHOTO = 'exists (select 1 from files f where f.id = t.file_fk and f.path is not null)'

// A line of a deleted route is left out, as on the web. `drawn` and not `r`, which a caller's `route` may name.
const lines = (
  route?: string,
) => `(select json_group_array(json_object('id', tr.nid, 'path', tr.path, 'topType', tr.top_type,
      'routeId', tr.route_fk,
      'name', (select drawn.name from routes drawn where drawn.nid = tr.route_fk),
      'gradeFk', (select drawn.user_grade_fk from routes drawn where drawn.nid = tr.route_fk)) order by tr.nid)
    from topo_routes tr
    where tr.topo_fk = t.nid and tr.path is not null${route ? ` and tr.route_fk = ${route}` : ''}
      and exists (select 1 from routes drawn
        where drawn.nid = tr.route_fk and drawn.block_fk = t.block_fk and drawn.deleted_at is null))`

/** SQL for the topos with a photo of the block whose id `block` is, for {@link toposOf}. With `route` only that one's lines. */
export const toposIn = (block: string, route?: string) => `(select json_group_array(json_object('id', t.nid,
        ${PHOTO},
        'lines', json(${lines(route)})) order by t."order", t.nid)
      from topos t where t.block_fk = ${block} and ${HAS_PHOTO})`

/** SQL for the photo of the first of them alone. Inside another JSON value it needs `json()`, or it may arrive as text. */
export const topoIn = (block: string) => `(select json_object(${PHOTO})
      from topos t where t.block_fk = ${block} and ${HAS_PHOTO} order by t."order", t.nid limit 1)`

/** `word` names a block without a name, with its place among its area's: "Block 3", as the map does. */
export const blockToposQuery = (blockId: number, word: string) => ({
  parameters: [blockId, word],
  sql: `select coalesce(nullif(b.name, ''), ?2 || ' ' || (coalesce(b."order", 0) + 1)) as block,
    ${toposIn('b.nid')} as topos
    from blocks b where b.nid = ?1`,
})

const photoOf = ({ height, path, width }: StoredPhoto): Photo => ({
  height: height ?? undefined,
  path,
  width: width ?? undefined,
})

/** A block's topo in its row. */
export const blockTopoOf = (photo: null | StoredPhoto | undefined): RowTopo | undefined =>
  photo ? { view: photoOf(photo) } : undefined

/** `undefined` for a block that is not on the device. */
export const blockToposOf = (row: BlockToposRow | null | undefined): BlockTopos | undefined =>
  row == null ? undefined : { block: row.block ?? '', topos: toposOf(row.topos) }

/** Reads {@link toposIn}. */
export const toposOf = (text: null | string | undefined): Topo[] =>
  (json<StoredTopo[]>(text) ?? []).map(({ id, lines, ...photo }) => ({
    ...photoOf(photo),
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
  }))

/**
 * As the viewer takes it: `undefined` while the topo may still come, `null` for a block that is not there once the
 * device has settled. Topos sync after their block, so the block alone does not tell.
 */
export function foundOf(row: BlockToposRow | undefined, topoId: number, settled: boolean) {
  const found = blockToposOf(row)
  if (settled) return found ?? null
  return found?.topos.some(({ id }) => id === topoId) ? found : undefined
}
