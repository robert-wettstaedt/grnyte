import type * as z from '$lib/components/forms/validation/zod'
import type { RemovalInput } from '$lib/entities/moderation/moderation/model/dto'
import { entityHref } from '$lib/entities/ref/href'
import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import type { updateAscentSchema } from '@grnyte/shared/entities/logbook/ascent/schema'
import type { AscentFormInput } from '../model/dto'

/** `direct` when the answer is needed at once (photos to attach): never queued, refused offline. */
export const createAscent = (values: AscentFormInput, { direct = false } = {}) =>
  write<{ id: number }>(mutators.ascents.create(values), {
    direct,
    redirectTo: entityHref('routes', values.routeId),
  })

/** Queued offline (design D10), so it leaves for the route it already knows, not the server's answer. */
export const updateAscent = (values: AscentFormInput, was: NonNullable<z.input<typeof updateAscentSchema>['was']>) =>
  write(mutators.ascents.update({ ...values, was }), { redirectTo: entityHref('routes', values.routeId) })

export const deleteAscent = (id: number | string, removal?: RemovalInput) =>
  write(mutators.ascents.delete({ id, removal }), { direct: removal != null })
