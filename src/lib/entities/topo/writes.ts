import type { RemovalInput } from '$lib/entities/moderation/dto'
import type * as z from '$lib/forms/zod'
import { getPowerSync } from '$lib/powersync/db.svelte'
import { mutators } from '$lib/sync/mutators'
import { write } from '$lib/sync/write'
import type { reorderToposSchema } from './dto'
import { keyedByUuid, type EditorSave } from './fingerprint'

export const createTopo = (blockId: number, fileId: string) =>
  write<{ id: number }>(mutators.topos.create({ blockId, fileId }))

export const replaceTopoImage = (topoId: number, fileId: string) =>
  write<{ id: number }>(mutators.topos.replaceImage({ fileId, topoId }))

export const deleteTopo = (id: number, removal?: RemovalInput) => write(mutators.topos.delete({ id, removal }))

export const reorderTopos = (args: z.input<typeof reorderToposSchema>) => write(mutators.topos.reorder(args))

/** Names each route by its uuid, read off the device, before the save is queued. */
export async function saveTopoLines(save: EditorSave) {
  const routeFks = [
    ...new Set([...save.lines, ...(save.was ?? [])].map((line) => line.routeFk).concat(save.touched ?? [])),
  ]
  const rows =
    routeFks.length === 0
      ? []
      : await getPowerSync().getAll<{ id: string; nid: number }>(
          `select id, nid from routes where nid in (${routeFks.map(() => '?').join(', ')})`,
          routeFks,
        )
  return write(mutators.topos.saveLines(keyedByUuid(save, new Map(rows.map((row) => [row.nid, row.id])))))
}
