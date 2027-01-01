import { resolve } from '$app/paths'
import type * as z from '$lib/components/forms/validation/zod'
import type { Deletion } from '$lib/entities/moderation/moderation/model/dto'
import { entityHref } from '$lib/entities/ref/href'
import { whileDeleting } from '$lib/sync/resource/deleting.svelte'
import { write } from '$lib/sync/write/write'
import { undoOfQueued } from '$lib/sync/write/writeResult'
import { mutators } from '$lib/sync/zero/mutators'
import type {
  createAreaSchema,
  mergeAreasSchema,
  moveAreasSchema,
  updateAreaSchema,
} from '@grnyte/shared/entities/guidebook/area/schema'
import type {
  addParkingSchema,
  AreaFormInput,
  DeleteAreaSnapshot,
  restoreAreaSchema,
  restoreParkingSchema,
} from '../model/dto'

/** Queued by both rows' uuids; lands on the survivor's page, `survivor` its page id. */
export const mergeAreas = (values: z.input<typeof mergeAreasSchema>, survivor: number) =>
  write(mutators.areas.merge(values), { redirectTo: entityHref('areas', survivor) })

/** Answers each moved area's old parent, which is what its Undo moves it back under. */
export const moveAreas = (values: z.input<typeof moveAreasSchema>) =>
  write<{ previous: { id: number | string; parentId: null | number | string }[] }>(mutators.areas.move(values))

/** Queued under its device id, so it lands on the new area's page offline too. */
export const createArea = (values: z.input<typeof createAreaSchema> & { uuid: string }) =>
  write<{ id: number }>(mutators.areas.create(values), { redirectTo: entityHref('areas', values.uuid) })

export const updateArea = (values: AreaFormInput, was: NonNullable<z.input<typeof updateAreaSchema>['was']>) =>
  write(mutators.areas.update({ ...values, was }), { redirectTo: entityHref('areas', values.id!) })

/** Leaves for the parent, or the map for a top-level area. Queued by its uuid, unless a moderator removes it. */
export const deleteArea = (...[area, removal]: Deletion<{ id: number; parentFk: null | number | undefined }>) =>
  whileDeleting('areas', area.id, async () => {
    const id = 'uuid' in area ? area.uuid : area.id
    const result = await write<DeleteAreaSnapshot>(mutators.areas.delete({ id, removal }), {
      direct: removal != null,
      redirectTo: area.parentFk == null ? resolve('/explore') : entityHref('areas', area.parentFk),
    })
    return undoOfQueued(result, { areaId: id, mode: 'soft' })
  })

export const restoreArea = (snapshot: z.input<typeof restoreAreaSchema>) =>
  write(mutators.areas.restore(snapshot), { redirectTo: () => entityHref('areas', snapshot.areaId) })

export const addParking = (values: z.input<typeof addParkingSchema>) =>
  write(mutators.areas.addParking(values), { redirectTo: entityHref('areas', values.areaId) })

export const deleteParking = (parking: { areaFk: number | undefined; id: number }) =>
  whileDeleting('parking', parking.id, () =>
    write<z.output<typeof restoreParkingSchema>>(mutators.areas.deleteParking({ id: parking.id }), {
      redirectTo: parking.areaFk == null ? undefined : entityHref('areas', parking.areaFk),
    }),
  )

export const restoreParking = (snapshot: z.input<typeof restoreParkingSchema>) =>
  write(mutators.areas.restoreParking(snapshot))
