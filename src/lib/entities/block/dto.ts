import type { Block } from '$lib/db/schema'
import type { AreaListItem } from '$lib/entities/area/dto'
import type { DisplayName } from '$lib/entities/displayName'
import type { Geolocation } from '$lib/entities/geolocation/dto'
import { boundedDegrees, deviceUuid, optionalCoordinate, rowId, rowIdFromString } from '$lib/forms/schemas'
import * as z from '$lib/forms/zod'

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

export type BlockListItem = {
  areas: AreaListItem[]
  id: number
  /** From `blockName`, so it is never blank: "Block 3" when the block has no name of its own. */
  name: DisplayName
  order: number
  regionFk: number
}

export const blockActionSchema = z.object({
  // A sector made offline is named by its device id.
  areaId: rowIdFromString,
  description: z._default(z.optional(z.string()), ''),
  // Checkbox-style hidden input: "true" when the pin is a rough guess, absent otherwise.
  estimated: z.pipe(
    z.optional(z.string()),
    z.transform((value) => value === 'true'),
  ),
  // A block made offline is named by its device id.
  id: z.optional(rowIdFromString),
  /** Fingerprint of the pin the form loaded. Defaulted, not optional: '' never equals a real one,
   *  so a client that sends none is refused. `createBlock` shares this schema and ignores it. */
  known: z._default(z.optional(z.string()), ''),
  lat: optionalCoordinate(90),
  long: optionalCoordinate(180),
  name: z._default(z.optional(z.string().check(z.trim())), ''),
})

export const createBlockSchema = z.extend(blockActionSchema, { uuid: deviceUuid })

/** Field shape the shared add/edit-block form binds to: `id` is set only when editing. */
export type BlockFormInput = z.input<typeof blockActionSchema>

/** Coordinates aimed at one live block, the shape both pin-only commands take. */
export const blockGeolocationSchema = z.object({ id: rowId, lat: boundedDegrees(90), long: boundedDegrees(180) })

const wasText = z.optional(z.nullable(z.string()))

/** `blocks.update`: `was` holds the seeded values of the fields it changed; `pin` null is "no pin" (design D1, D2). */
export const updateBlockSchema = z.extend(blockActionSchema, {
  was: z.optional(
    z.strictObject({
      description: wasText,
      name: wasText,
      pin: z.optional(z.nullable(z.strictObject({ estimated: z.boolean(), lat: z.number(), long: z.number() }))),
    }),
  ),
})

/** `blocks.setGeolocation`: `was` is the seeded pin's coordinates, null when it had none. */
export const setBlockGeolocationSchema = z.extend(blockGeolocationSchema, {
  was: z.optional(z.nullable(z.strictObject({ lat: z.number(), long: z.number() }))),
})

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

/** What the reorder screen submits: the ids it could see, top to bottom. */
export const reorderBlocksSchema = z.object({
  areaId: rowId,
  orderedIds: z.array(rowId),
  /** `orderFingerprint` of the block uuids in the order the page started from: refused when it changed since. */
  was: z.optional(z.string()),
})

/** `blocks.merge`. `values` carries only what the person was asked about; `geolocationFrom` names the side whose
 *  geolocation is kept (a device-made one has no id the server knows), `geolocationFk` its id from older clients.
 *  Strict, because the server writes it past RLS. */
export const mergeBlocksSchema = z.object({
  sourceId: rowId,
  survivorId: rowId,
  values: z.strictObject({
    description: z.optional(z.string()),
    geolocationFk: z.optional(z.number()),
    geolocationFrom: z.optional(z.enum(['source', 'survivor'])),
    name: z.optional(z.string().check(z.trim())),
  }),
  /** The survivor's value of each field the patch overwrites, as the device showed it: refused when one changed. */
  was: z.optional(
    z.strictObject({ description: wasText, geolocationFk: z.optional(z.nullable(z.number())), name: wasText }),
  ),
})

/** `blocks.move`. `restoreOrder` is an Undo's: the area's slot order from before the move. */
export const moveBlocksSchema = z.object({
  areaId: rowId,
  blockIds: z.array(rowId).check(z.minLength(1)),
  restoreOrder: z.optional(z.array(rowId)),
  /** The Undo of a queued move it cancels, by write id; the server ignores it. */
  undoes: z.optional(z.string()),
  /** Each block's area as the device showed it, keyed as `blockIds` names it: refused when it moved first. */
  was: z.optional(z.record(z.string(), rowId)),
})
