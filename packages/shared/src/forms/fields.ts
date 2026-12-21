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

/** A row named by its serial, or by the device uuid it was made under offline. Form-encoded, then as a number. */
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
