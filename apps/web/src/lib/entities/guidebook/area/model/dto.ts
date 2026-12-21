import { boundedDegrees, coordinate, deviceUuid, formError, rowId } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import type { Geolocation } from '$lib/entities/guidebook/attributes/geolocation/model/dto'
import type { DisplayName } from '$lib/entities/ref/displayName'
import type { Area } from '$lib/infra/db/schema/schema'
import { intFromString, rowIdFromString, stringToIntOptional } from '@grnyte/shared/forms/fields'

export interface AreaDetail extends AreaListItem {
  createdAt: Date | undefined
  createdBy: null | number
  description: string
  geoPaths: string[]
  /** The stored parent, which a delete leaves for; absent on a top-level area. */
  parentFk: number | undefined
  parkingLocations: Geolocation[]
  /** A queued edit not uploaded yet; only the PowerSync device writes it. */
  pending: boolean
  /** The stored name, blank allowed: what a merge compares and writes. */
  rawName: null | string
  regionFk: number
  /** The device id, synced as the row id: a link to a row not uploaded yet names it. */
  uuid: string
}

export interface AreaListItem {
  areas: AreaListItem[]
  id: number
  /** From `toDisplayName`, so it is never blank. A plain string will not assign here. */
  name: DisplayName
  type: 'area' | 'sector' | null
}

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

/** Field shape the shared area form (`AreaFormFields`) binds to: same for create and edit. */
export type AreaFormInput = z.input<typeof areaActionSchema>

const wasText = z.optional(z.nullable(z.string()))

/** `areas.create`: the parent may be a row made offline, named by its uuid. */
export const createAreaSchema = z.extend(areaActionSchema, {
  parentFk: z.union([stringToIntOptional, z.uuid()]),
  uuid: deviceUuid,
})

/** `areas.update`: `was` holds the seeded values of the fields it changed, only the editable ones (design D1). */
export const updateAreaSchema = z.extend(areaActionSchema, {
  was: z.strictObject({ description: wasText, name: wasText }),
})

export const restoreAreaSchema = z.discriminatedUnion('mode', [
  z.object({
    area: z.object({
      description: z.optional(z.nullable(z.string())),
      geoPaths: z.optional(z.nullable(z.array(z.string()))),
      name: z.string(),
      parentFk: z.optional(z.nullable(z.number())),
      regionFk: z.number(),
      walkingPaths: z.optional(z.nullable(z.array(z.string()))),
    }),
    areaId: z.number(),
    mode: z.literal('hard'),
    // Bounded like every other coordinate this app accepts (`coordinate(90)` on `addParking`).
    // `geolocations` has no CHECK constraint, so an unbounded snapshot was the one door that could
    // store a parking at lat 999 and drag every map that fits its markers along with it.
    parking: z.array(z.object({ lat: boundedDegrees(90), long: boundedDegrees(180) })),
    // Missing from a tab older than the device ids; the restore then mints a new one.
    uuid: z.optional(z.uuid()),
  }),
  // No `deletedAt` to accept: the restore reads it off the stored area, not the client (see `softRestoreArea`).
  z.object({ areaId: rowId, mode: z.literal('soft') }),
])

/** Snapshot `deleteArea` returns so `restoreArea` can undo either delete path. */
export type DeleteAreaSnapshot =
  | {
      // No `type`: it is derived state (`refreshAreaType`), so the restore recomputes it rather than
      // trusting a value that has been through the client. A hard delete only ever runs on an area
      // with no blocks and no sub-areas, which is exactly the state that derives to `null` anyway.
      area: Pick<Area, 'description' | 'geoPaths' | 'name' | 'parentFk' | 'regionFk' | 'walkingPaths'>
      areaId: number
      mode: 'hard'
      parking: { lat: number; long: number }[]
      uuid: string
    }
  // No `deletedAt`: read off the stored row rather than accepted from the client (see `softRestoreArea`).
  | { areaId: number | string; mode: 'soft' }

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
  was: z.strictObject({ description: wasText, name: wasText }),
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

export const addParkingSchema = z.object({
  areaId: rowIdFromString,
  lat: coordinate(90),
  long: coordinate(180),
  path: z.optional(z.string()),
})

/** What `deleteParking` answers and `restoreParking` takes back. */
export const restoreParkingSchema = z.object({
  areaId: z.number(),
  lat: boundedDegrees(90),
  long: boundedDegrees(180),
  path: z.optional(z.string()),
})
