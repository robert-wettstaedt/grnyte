import type { RemovalInput } from '$lib/entities/moderation/dto'
import type * as z from '$lib/forms/zod'
import { mutators } from '$lib/zero/mutators'
import { write } from '$lib/zero/write'
import { entityHref } from '../href'
import type { AscentFormInput, updateAscentSchema } from './dto'

/** `direct` when the answer is needed at once (photos to attach): never queued, refused offline. */
export const createAscent = (values: AscentFormInput, { direct = false } = {}) =>
  write<{ id: number }>(mutators.ascents.create(values), {
    direct,
    redirectTo: entityHref('routes', Number(values.routeId)),
  })

/** Queued offline (design D10), so it leaves for the route it already knows, not the server's answer. */
export const updateAscent = (values: AscentFormInput, was: NonNullable<z.input<typeof updateAscentSchema>['was']>) =>
  write(mutators.ascents.update({ ...values, was }), { redirectTo: entityHref('routes', Number(values.routeId)) })

export const deleteAscent = (id: number, removal?: RemovalInput) => write(mutators.ascents.delete({ id, removal }))
