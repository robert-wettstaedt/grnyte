import { deviceUuid, optionalCoordinate, rowIdFromString, wasText } from '#forms/fields'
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
