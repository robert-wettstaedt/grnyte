import { rowIdFromString, stringToIntOptional } from '#forms/fields'
import { formError } from '#forms/formError'
import * as z from '#forms/zod'

/** The add/edit-ascent form's fields, and the `ascents` mutators' args. */
export const ascentActionSchema = z.object({
  dateTime: z.iso.date({ error: formError('form_required') }),
  gradeFk: stringToIntOptional,
  humidity: z.pipe(
    stringToIntOptional,
    z.optional(z.int().check(z.gte(0, formError('form_numInvalid')), z.lte(100, formError('form_numInvalid')))),
  ),
  id: z.union([stringToIntOptional, z.uuid()]),
  notes: z._default(z.optional(z.string()), ''),
  // 1–3 stars; the field is absent when unrated (same convention as the route form).
  rating: z.pipe(stringToIntOptional, z.optional(z.int().check(z.gte(1), z.lte(3)))),
  routeId: rowIdFromString,
  temperature: z.pipe(
    stringToIntOptional,
    z.optional(z.int().check(z.gte(-30, formError('form_numInvalid')), z.lte(50, formError('form_numInvalid')))),
  ),
  type: z.enum(['flash', 'redpoint', 'repeat', 'attempt'], {
    error: formError('form_required'),
  }),
  /** Made on the device; a queued create sent again answers the ascent it already made. */
  uuid: z.optional(z.uuid()),
})

const wasScalar = z.optional(z.nullable(z.union([z.string(), z.number()])))

/** `ascents.update`: `was` holds the seeded values of the fields it changed (design D1, D10). */
export const updateAscentSchema = z.extend(ascentActionSchema, {
  id: z.optional(rowIdFromString),
  was: z.strictObject({
    dateTime: wasScalar,
    gradeFk: wasScalar,
    humidity: wasScalar,
    notes: wasScalar,
    rating: wasScalar,
    temperature: wasScalar,
    type: wasScalar,
  }),
})
