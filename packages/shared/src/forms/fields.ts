import { formError } from '#forms/formError'
import * as z from '#forms/zod'

/** `stringToInt`, with the message a particular field wants when the value is missing or not a
 *  number. "Enter a valid number" is wrong under a `<select>`, where nothing can be entered. */
export function intFromString(invalid: string, required = invalid) {
  return z.codec(z.string({ error: required }).check(z.regex(z.regexes.integer, invalid)), z.int(), {
    decode: (str) => Number.parseInt(str, 10),
    encode: (num) => num.toString(),
  })
}

export const stringToInt = intFromString(formError('form_numInvalid'), formError('form_required'))

/** A row named by its serial, or by the device uuid it was made under offline. */
export const rowId = z.union([z.int(), z.uuid()])
/** A create's device uuid; tabs from before the device ids send none. */
export const deviceUuid = z.optional(z.uuid())

/** `rowId` as a form sends it: form-encoded, then as a number. */
export const rowIdFromString = z.union([stringToInt, z.uuid()])

export const stringToIntOptional = z.codec(
  z.optional(
    z.union([
      z.literal(''),
      z.string({ error: formError('form_required') }).check(z.regex(z.regexes.integer, formError('form_numInvalid'))),
    ]),
  ),
  z.optional(z.int()),
  {
    decode: (str) => (str == null || str === '' ? undefined : Number.parseInt(str, 10)),
    encode: (num) => (num == null ? '' : num.toString()),
  },
)

export const stringToNumberOptional = z.codec(
  z.optional(
    z.union([
      z.literal(''),
      z.string({ error: formError('form_required') }).check(z.regex(z.regexes.number, formError('form_numInvalid'))),
    ]),
  ),
  z.optional(z.number()),
  {
    decode: (str) => (str == null || str === '' ? undefined : Number.parseFloat(str)),
    encode: (num) => (num == null ? '' : num.toString()),
  },
)

/** Decimal degrees bounded to ±`limit` (90 for latitude, 180 for longitude), as a number: `geolocations` has no CHECK
 *  constraint, so every coordinate path needs this one. */
export const boundedDegrees = (limit: number) =>
  z
    .number()
    .check(
      z.gte(-limit, { error: formError('form_numInvalid') }),
      z.lte(limit, { error: formError('form_numInvalid') }),
    )

/** A decimal-degree form field that may be omitted (empty string → undefined). */
export const optionalCoordinate = (limit: number) => z.pipe(stringToNumberOptional, z.optional(boundedDegrees(limit)))

/** A text field's seeded value in an edit's `was`, absent when the edit did not change it. */
export const wasText = z.optional(z.nullable(z.string()))

/** `wasText` for a field that holds a text or a number. */
export const wasScalar = z.optional(z.nullable(z.union([z.string(), z.number()])))
