import { rowId } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import type { AreaListItem } from '$lib/entities/guidebook/area/model/dto'
import type { Geolocation } from '$lib/entities/guidebook/attributes/geolocation/model/dto'
import type { DisplayName } from '$lib/entities/ref/displayName'
import type { Block } from '$lib/infra/db/schema/schema'
import { blockActionSchema } from '@grnyte/shared/entities/guidebook/block/schema'
import { boundedDegrees } from '@grnyte/shared/forms/fields'

export type BlockDetail = BlockListItem & {
  /** The stored parent, which a delete leaves for: never read off the `areas` trail, which may lag. */
  areaFk: number
  createdAt: Date | undefined
  createdBy: null | number
  /** Markdown, with entity references and user mentions. '' when unset, never null. */
  description: string
  geolocation: Geolocation | undefined
  /** Live graded routes per grade id, from `blocks.grade_counts`: the map's donut without the routes. */
  gradeCounts: Map<number, number>
  /** A queued edit not uploaded yet; only the PowerSync device writes it. */
  pending: boolean
  /** The stored name as typed: empty for auto-numbered blocks. `name` is the display
   *  fallback ("Block 2"); editing must prefill from this so a blank block stays blank. */
  rawName: string
  /** Every live route, ungraded too, from `blocks.grade_counts`. */
  routeCount: number
  /** One entry per topo image, in topo order: the `topos` row id (links to the
   *  topo page), `files.path` plus the stored EXIF-oriented pixel size (missing
   *  for files not yet backfilled). */
  topoImages: { height?: number; id: number; path: string; width?: number }[]
  /** The device id, synced as the row id: a link to a row not uploaded yet names it. */
  uuid: string
}

/** Field shape the shared add/edit-block form binds to: `id` is set only when editing. */
export type BlockFormInput = z.input<typeof blockActionSchema>

export type BlockListItem = {
  areas: AreaListItem[]
  id: number
  /** From `blockName`, so it is never blank: "Block 3" when the block has no name of its own. */
  name: DisplayName
  order: number
  regionFk: number
}

export const restoreBlockSchema = z.discriminatedUnion('mode', [
  z.object({
    areaFk: z.number(),
    block: z.object({
      description: z.nullable(z.string()),
      name: z.string(),
      order: z.number(),
      regionFk: z.number(),
    }),
    blockId: z.number(),
    // Bounded like every other coordinate this app accepts (`coordinate(90)` on the block form,
    // `blockGeolocationSchema` on the pin mutators). `geolocations` has no CHECK constraint,
    // so an unbounded snapshot was the one door that could park a block at lat 999.
    geolocation: z.nullable(z.object({ estimated: z.boolean(), lat: boundedDegrees(90), long: boundedDegrees(180) })),
    mode: z.literal('hard'),
    // Missing from a tab older than the device ids; the restore then mints a new one.
    uuid: z.optional(z.uuid()),
  }),
  // No `deletedAt` to accept: the restore reads it off the stored block.
  z.object({ blockId: rowId, mode: z.literal('soft') }),
])

/** Snapshot `deleteBlock` returns so `restoreBlock` can undo either delete path.
 *  The hard path carries `order` so the restore can slot the block back where it was. */
export type DeleteBlockSnapshot =
  | {
      areaFk: number
      block: Pick<Block, 'description' | 'name' | 'order' | 'regionFk'>
      blockId: number
      geolocation: null | { estimated: boolean; lat: number; long: number }
      mode: 'hard'
      uuid: string
    }
  // No `deletedAt`: read off the stored block rather than accepted from the client (see `softRestoreBlock`).
  | { blockId: number | string; mode: 'soft' }
