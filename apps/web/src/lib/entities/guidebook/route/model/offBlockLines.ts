import { offBlockLinesFingerprint, type OffBlockLine } from '$lib/entities/guidebook/topo/editor/fingerprint'

type Reader = { getAll<T>(sql: string, params?: unknown[]): Promise<T[]> }

/** On the device, the topo lines these routes would leave behind on a block other than `blockId`, as
 *  `linesOffBlock` selects them on the server. Ids are device ids. */
export function offBlockLinesOnDevice(db: Reader, routeIds: readonly number[], blockId: number) {
  return db.getAll<OffBlockLine>(
    `select tr.topo_fk as "topoId", r.uuid as route, tr.path from topo_routes tr
     join routes r on r.nid = tr.route_fk join topos t on t.nid = tr.topo_fk
     where tr.route_fk in (${routeIds.map(() => '?').join(',')}) and t.block_fk is not ?`,
    [...routeIds, blockId],
  )
}

/** The fingerprint a route move sends for the lines it removes. */
export const moveTopoLines = async (db: Reader, routeIds: readonly number[], blockId: number) =>
  offBlockLinesFingerprint(await offBlockLinesOnDevice(db, routeIds, blockId))

/** The fingerprint a route merge sends for the source's lines off the survivor's block. */
export async function mergeTopoLines(db: Reader, sourceId: number, survivorId: number) {
  const [survivor] = await db.getAll<{ blockFk: number }>('select block_fk as "blockFk" from routes where nid = ?', [
    survivorId,
  ])
  return moveTopoLines(db, [sourceId], survivor.blockFk)
}
