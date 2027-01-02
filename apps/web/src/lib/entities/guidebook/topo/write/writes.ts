import type * as z from '$lib/components/forms/validation/zod'
import type { RemovalInput } from '$lib/entities/moderation/moderation/model/dto'
import { getPowerSync } from '$lib/sync/powersync/db/db.svelte'
import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import type { reorderToposSchema } from '@grnyte/shared/entities/guidebook/topo/schema'
import type { LineChange } from '@grnyte/shared/topo/editor/line'

export const createTopo = (blockId: number, fileId: string) =>
  write<{ id: number }>(mutators.topos.create({ blockId, fileId }))

export const replaceTopoImage = (topoId: number, fileId: string) =>
  write<{ id: number }>(mutators.topos.replaceImage({ fileId, topoId }))

/** An own photo's delete queues on the device; a moderator's removal of someone else's writes direct. */
export const deleteTopo = (id: number, removal?: RemovalInput) =>
  write(mutators.topos.delete({ id, removal }), { direct: removal != null })

export const reorderTopos = (args: z.input<typeof reorderToposSchema>) => write(mutators.topos.reorder(args))

/** Names each route by its uuid, read off the device, before the save is queued: it keeps its key once a route
 *  made offline uploads. */
export async function saveTopoLines({ changes, topoId }: { changes: LineChange[]; topoId: number }) {
  const routeFks = changes.map((change) => change.routeFk)
  const rows =
    routeFks.length === 0
      ? []
      : await getPowerSync().getAll<{ id: string; nid: number }>(
          `select id, nid from routes where nid in (${routeFks.map(() => '?').join(', ')})`,
          routeFks,
        )
  const uuids = new Map(rows.map((row) => [row.nid, row.id]))
  return write(
    mutators.topos.saveLines({
      changes: changes.map((change) => ({ ...change, routeFk: uuids.get(change.routeFk) ?? change.routeFk })),
      topoId,
    }),
  )
}
