import * as z from '$lib/components/forms/validation/zod'
import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import {
  createAreaSchema,
  mergeAreasSchema,
  moveAreasSchema,
  updateAreaSchema,
} from '@grnyte/shared/entities/guidebook/area/schema'
import { defineMutator } from '@rocicorp/zero'
import { addParkingSchema, restoreAreaSchema, restoreParkingSchema } from '../model/dto'

// Each validates and writes nothing: forms, creates and deletes wait for the server (ids are serial).
const waitForServer = async () => {}

// Native app, first build 0.1.0, calls `addParking`, `merge`, `move` and `update`.
export const areasMutatorDefs = {
  areas: {
    addParking: defineMutator(addParkingSchema, waitForServer),
    create: defineMutator(createAreaSchema, waitForServer),
    delete: defineMutator(removableRowArgs, waitForServer),
    deleteParking: defineMutator(z.object({ id: z.number() }), waitForServer),
    merge: defineMutator(mergeAreasSchema, waitForServer),
    move: defineMutator(moveAreasSchema, waitForServer),
    restore: defineMutator(restoreAreaSchema, waitForServer),
    restoreParking: defineMutator(restoreParkingSchema, waitForServer),
    update: defineMutator(updateAreaSchema, waitForServer),
  },
}
