import type { ChangeTopo } from '@grnyte/shared/entities/feed/event/change/change'
import { toposIn, toposOf } from '../../../topo/data/topoQuery'
import type { Changed } from '../changed'

export interface ToposRow {
  /** JSON. */
  topos: string
}

/** The topos of each block that holds one of some topos today: a merge moves them, and the edits stay with the old block.
 *  A deleted block leaves the device, its topos do not. */
export const TOPOS_SQL = `select ${toposIn('held.block')} as topos
  from (select distinct block_fk as block from topos
    where nid in (select value from json_each(?)) and exists (select 1 from blocks b where b.nid = topos.block_fk)) held`

export const topoIdsOf = (changed: readonly Changed[]): number[] => [
  ...new Set(
    changed.flatMap(({ lines }) =>
      lines.flatMap(({ decoded }) => (decoded.kind === 'topo' ? (decoded.change.topoId ?? []) : [])),
    ),
  ),
]

export const toposById = (rows: readonly ToposRow[]): ReadonlyMap<number, ChangeTopo> =>
  new Map(
    rows
      .flatMap(({ topos }) => toposOf(topos))
      .map(({ height, id, lines, path, width }) => [
        id,
        { imageHeight: height, imagePath: path, imageWidth: width, lines },
      ]),
  )
