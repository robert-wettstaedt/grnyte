import { resolve } from '$app/paths'
import type { RemovalInput } from '$lib/entities/moderation/dto'
import type * as z from '$lib/forms/zod'
import { whileDeleting } from '$lib/sync/deleting.svelte'
import { mutators } from '$lib/sync/mutators'
import { write } from '$lib/sync/write'
import { entityHref } from '../href'
import type {
  addParkingSchema,
  AreaFormInput,
  createAreaSchema,
  DeleteAreaSnapshot,
  mergeAreasSchema,
  moveAreasSchema,
  restoreAreaSchema,
  restoreParkingSchema,
  updateAreaSchema,
} from './dto'

/** Lands on the survivor: the source is gone once this answers. */
export const mergeAreas = (values: z.input<typeof mergeAreasSchema>) =>
  write(mutators.areas.merge(values), { redirectTo: entityHref('areas', values.survivorId) })

/** Answers each moved area's old parent, which is what its Undo moves it back under. */
export const moveAreas = (values: z.input<typeof moveAreasSchema>) =>
  write<{ previous: { id: number; parentId: null | number }[] }>(mutators.areas.move(values))

/** Queued under its device id, so it lands on the new area's page offline too. */
export const createArea = (values: z.input<typeof createAreaSchema> & { uuid: string }) =>
  write<{ id: number }>(mutators.areas.create(values), { redirectTo: entityHref('areas', values.uuid) })

export const updateArea = (values: AreaFormInput, was: NonNullable<z.input<typeof updateAreaSchema>['was']>) =>
  write(mutators.areas.update({ ...values, was }), { redirectTo: entityHref('areas', Number(values.id)) })

/** Leaves for the parent, or the map for a top-level area. */
export const deleteArea = (area: { id: number; parentFk: null | number | undefined }, removal?: RemovalInput) =>
  whileDeleting('areas', area.id, () =>
    write<DeleteAreaSnapshot>(mutators.areas.delete({ id: area.id, removal }), {
      redirectTo: area.parentFk == null ? resolve('/explore') : entityHref('areas', area.parentFk),
    }),
  )

export const restoreArea = (snapshot: z.input<typeof restoreAreaSchema>) =>
  write<{ areaId: number }>(mutators.areas.restore(snapshot), {
    redirectTo: ({ areaId }) => entityHref('areas', areaId),
  })

export const addParking = (values: z.input<typeof addParkingSchema>) =>
  write(mutators.areas.addParking(values), { redirectTo: entityHref('areas', Number(values.areaId)) })

export const deleteParking = (parking: { areaFk: number | undefined; id: number }) =>
  whileDeleting('parking', parking.id, () =>
    write<z.output<typeof restoreParkingSchema>>(mutators.areas.deleteParking({ id: parking.id }), {
      redirectTo: parking.areaFk == null ? undefined : entityHref('areas', parking.areaFk),
    }),
  )

export const restoreParking = (snapshot: z.input<typeof restoreParkingSchema>) =>
  write(mutators.areas.restoreParking(snapshot))
