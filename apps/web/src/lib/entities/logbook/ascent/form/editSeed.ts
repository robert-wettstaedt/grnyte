import { restoreFields, type RefusedWrite } from '$lib/components/forms/seed/was'
import type * as z from '$lib/components/forms/validation/zod'
import { rowRef } from '$lib/entities/device/deviceId.svelte'
import type { updateAscentSchema } from '@grnyte/shared/entities/logbook/ascent/schema'
import { wasOf } from '@grnyte/shared/forms/was'
import type { AscentDetail, AscentFormInput } from '../model/dto'

const FIELDS = ['dateTime', 'gradeFk', 'humidity', 'notes', 'rating', 'temperature', 'type'] as const

const text = (value: number | undefined) => (value == null ? '' : String(value))

/** What an ascent edit form loads, in the shape its inputs hold. Also the basis of its `was`. */
export function ascentEditSeed(ascent: AscentDetail) {
  return {
    // A pg date synced as UTC-midnight millis.
    dateTime: ascent.dateTime == null ? '' : new Date(ascent.dateTime).toISOString().slice(0, 10),
    gradeFk: text(ascent.gradeFk),
    humidity: text(ascent.humidity),
    id: rowRef(ascent),
    notes: ascent.notes,
    rating: ascent.rating ? String(ascent.rating) : '',
    routeId: String(ascent.routeFk),
    temperature: text(ascent.temperature),
    type: ascent.type,
  } satisfies AscentFormInput
}

/** The seeded value of every field this save changed (design D1). */
export const ascentEditWas = (
  seed: ReturnType<typeof ascentEditSeed>,
  values: AscentFormInput,
): NonNullable<z.input<typeof updateAscentSchema>['was']> => wasOf(seed, values, FIELDS)

/** A refused edit group laid on the seed; `was` stays the device's, from {@link ascentEditSeed}. */
export const ascentRestore = (seeded: ReturnType<typeof ascentEditSeed>, writes: RefusedWrite[]) =>
  restoreFields(seeded, writes, FIELDS)
