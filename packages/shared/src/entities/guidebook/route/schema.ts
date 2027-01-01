import { deviceUuid, rowIdFromString, stringToIntOptional, wasScalar } from '#forms/fields'
import { formError } from '#forms/formError'
import * as z from '#forms/zod'

const faClimberSchema = z.object({
  name: z
    .string({ error: formError('form_required') })
    .check(z.trim(), z.minLength(1, { error: formError('form_required') })),
  userFk: stringToIntOptional,
})

/** The add/edit-route form's fields. Shared with the `routes.update` mutator, which validates them
 *  on both client and server. */
export const routeActionSchema = z.object({
  // A block made offline is named by its device id.
  blockId: rowIdFromString,
  description: z._default(z.optional(z.string()), ''),
  firstAscensionists: z._default(z.optional(z.array(faClimberSchema)), []),
  firstAscentYear: z.pipe(
    stringToIntOptional,
    z.optional(z.int().check(z.gte(1900, formError('form_numInvalid')), z.lte(2100, formError('form_numInvalid')))),
  ),
  gradeFk: stringToIntOptional,
  // A route made offline is named by its device id.
  id: z.union([stringToIntOptional, z.uuid()]),
  name: z._default(z.optional(z.string().check(z.trim())), ''),
  // 1–3 stars; the field is absent when unrated (0 stars → no rating, not "0 stars").
  rating: z.pipe(stringToIntOptional, z.optional(z.int().check(z.gte(1), z.lte(3)))),
  tags: z._default(z.optional(z.array(z.string())), []),
})

/** `routes.update`: `was` holds the seeded values of the fields it changed, only the editable ones (design D1). */
export const updateRouteSchema = z.extend(routeActionSchema, {
  was: z.strictObject({
    description: wasScalar,
    firstAscensionists: z.optional(z.array(faClimberSchema)),
    firstAscentYear: wasScalar,
    gradeFk: wasScalar,
    name: wasScalar,
    rating: wasScalar,
    tags: z.optional(z.array(z.string())),
  }),
})

/** `routes.create`: the route's device uuid goes along. */
export const createRouteSchema = z.extend(routeActionSchema, { uuid: deviceUuid })
