import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import {
  createRouteSchema,
  mergeRoutesSchema,
  moveRoutesSchema,
  updateRouteSchema,
} from '@grnyte/shared/entities/guidebook/route/schema'
import { defineMutator } from '@rocicorp/zero'
import { restoreRouteSchema } from '../model/dto'

// Each validates and writes nothing: a form, a create and a delete wait for the server, and ids are
// serial, so a local row would show something the server then replaces.
const waitForServer = async () => {}

// Native app, first build 0.1.0, calls `merge`, `move` and `update`.
export const routesMutatorDefs = {
  routes: {
    create: defineMutator(createRouteSchema, waitForServer),
    delete: defineMutator(removableRowArgs, waitForServer),
    merge: defineMutator(mergeRoutesSchema, waitForServer),
    move: defineMutator(moveRoutesSchema, waitForServer),
    restore: defineMutator(restoreRouteSchema, waitForServer),
    update: defineMutator(updateRouteSchema, waitForServer),
  },
}
