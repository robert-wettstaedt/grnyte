import { deviceUuid, intFromString, rowId, rowIdFromString, stringToIntOptional, wasText } from '#forms/fields'
import { formError } from '#forms/formError'
import * as z from '#forms/zod'

/** The add/edit-area form's fields. */
export const areaActionSchema = z.object({
  description: z._default(z.optional(z.string()), ''),
  // An area made offline is named by its device id.
  id: z.optional(rowIdFromString),
  name: z
    .string({ error: formError('form_required') })
    .check(z.trim(), z.minLength(3, { error: formError('form_charsMin', { count: 3 }) })),
  // For `parentFk`, `stringToIntOptional` and not `z.optional(stringToInt)`. The latter admits
  // `undefined` and nothing else, while a top-level area's hidden `parentFk` submits an EMPTY
  // STRING. That was refused with `form_numInvalid` on a field the edit form does not render, so
  // Save did nothing and said nothing. "No parent" and "field absent" are the same thing here, and
  // both spell '' in a form. `id` above is the other case and is fine as it stands: the form omits
  // it entirely on a create rather than submitting it blank.
  parentFk: stringToIntOptional,
  // Not `stringToInt`: this renders as a `<select>`, and its generic "enter a valid number" was
  // being shown to somebody whose only available action is to pick one.
  regionFk: intFromString(formError('areas_regionRequired')),
})

/** `areas.update`: `was` holds the seeded values of the fields it changed, only the editable ones (design D1). */
export const updateAreaSchema = z.extend(areaActionSchema, {
  was: z.strictObject({ description: wasText, name: wasText }),
})

/** `areas.create`: the parent may be a row made offline, named by its uuid. */
export const createAreaSchema = z.extend(areaActionSchema, {
  parentFk: z.union([stringToIntOptional, z.uuid()]),
  uuid: deviceUuid,
})

/** `areas.merge`. `values` carries only what the person was asked about; strict, because the server writes it
 *  past RLS. */
export const mergeAreasSchema = z.object({
  sourceId: rowId,
  survivorId: rowId,
  values: z.strictObject({
    description: z.optional(z.string()),
    name: z.optional(z.string().check(z.trim(), z.minLength(1))),
  }),
  /** The survivor's value of each field the patch overwrites, as the device showed it: refused when one changed. */
  was: updateAreaSchema.shape.was,
})

/** `areas.move`. `parentId` null moves the areas to the top level of their region. */
export const moveAreasSchema = z.object({
  areaIds: z.array(rowId).check(z.minLength(1)),
  parentId: z.nullable(rowId),
  /** The Undo of a queued move it cancels, by write id; the server ignores it. */
  undoes: z.optional(z.string()),
  /** Each area's parent as the device showed it (null: the top level), keyed as `areaIds` names it. */
  was: z.record(z.string(), z.nullable(rowId)),
})
