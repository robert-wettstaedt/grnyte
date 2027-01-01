import { deviceUuid, rowId, rowIdFromString, stringToIntOptional, wasScalar } from '#forms/fields'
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

/** `routes.move`: one block for one or several routes. */
export const moveRoutesSchema = z.object({
  blockId: rowId,
  routeIds: z.array(rowId).check(z.minLength(1)),
  /** `offBlockLinesFingerprint` of the lines the confirmation showed: refused when they changed since. */
  topoLines: z.string(),
  /** The Undo of a queued move it cancels, by write id; the server ignores it. */
  undoes: z.optional(z.string()),
  /** Each route's block as the device showed it, keyed as `routeIds` names it: refused when it moved first. */
  was: z.record(z.string(), rowId),
})

/** `routes.merge`. `values` carries only the fields the person was asked about, as the values they picked;
 *  strict, because the server writes them past RLS. */
export const mergeRoutesSchema = z.object({
  sourceId: rowId,
  survivorId: rowId,
  /** As `moveRoutesSchema.topoLines`. */
  topoLines: z.string(),
  values: z.strictObject({
    description: z.optional(z.string()),
    firstAscentYear: z.optional(z.int().check(z.gte(1900), z.lte(2100))),
    gradeFk: z.optional(z.number()),
    name: z.optional(z.string().check(z.trim(), z.minLength(1))),
    rating: z.optional(z.int().check(z.gte(1), z.lte(3))),
  }),
  /** The survivor's value of each field the patch overwrites, as the device showed it: refused when one changed. */
  was: z.strictObject({
    description: wasScalar,
    firstAscentYear: wasScalar,
    gradeFk: wasScalar,
    name: wasScalar,
    rating: wasScalar,
  }),
})
