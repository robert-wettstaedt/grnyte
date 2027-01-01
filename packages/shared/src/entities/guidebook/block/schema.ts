import { boundedDegrees, deviceUuid, optionalCoordinate, rowId, rowIdFromString, wasText } from '#forms/fields'
import * as z from '#forms/zod'

/** The add/edit-block form's fields. */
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
  lat: optionalCoordinate(90),
  long: optionalCoordinate(180),
  name: z._default(z.optional(z.string().check(z.trim())), ''),
})

/** `blocks.update`: `was` holds the seeded values of the fields it changed; `pin` null is "no pin" (design D1, D2). */
export const updateBlockSchema = z.extend(blockActionSchema, {
  was: z.strictObject({
    description: wasText,
    name: wasText,
    pin: z.optional(z.nullable(z.strictObject({ estimated: z.boolean(), lat: z.number(), long: z.number() }))),
  }),
})

/** `blocks.create`: the block's device uuid goes along. */
export const createBlockSchema = z.extend(blockActionSchema, { uuid: deviceUuid })

/** Coordinates aimed at one live block, the shape both pin-only commands take. */
export const blockGeolocationSchema = z.object({ id: rowId, lat: boundedDegrees(90), long: boundedDegrees(180) })

/** `blocks.setGeolocation`: `was` is the seeded pin's coordinates, null when it had none. */
export const setBlockGeolocationSchema = z.extend(blockGeolocationSchema, {
  was: z.nullable(z.strictObject({ lat: z.number(), long: z.number() })),
})

/** What the reorder screen submits: the ids it could see, top to bottom. */
export const reorderBlocksSchema = z.object({
  areaId: rowId,
  orderedIds: z.array(rowId),
  /** `orderFingerprint` of the block uuids in the order the page started from: refused when it changed since. */
  was: z.string(),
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
  was: z.strictObject({ description: wasText, geolocationFk: z.optional(z.nullable(z.number())), name: wasText }),
})

/** `blocks.move`. `restoreOrder` is an Undo's: the area's slot order from before the move. */
export const moveBlocksSchema = z.object({
  areaId: rowId,
  blockIds: z.array(rowId).check(z.minLength(1)),
  restoreOrder: z.optional(z.array(rowId)),
  /** The Undo of a queued move it cancels, by write id; the server ignores it. */
  undoes: z.optional(z.string()),
  /** Each block's area as the device showed it, keyed as `blockIds` names it: refused when it moved first. */
  was: z.record(z.string(), rowId),
})
