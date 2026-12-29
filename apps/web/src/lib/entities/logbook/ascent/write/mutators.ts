import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import { ascentActionSchema, updateAscentSchema } from '@grnyte/shared/entities/logbook/ascent/schema'
import { defineMutator } from '@rocicorp/zero'

// Validate and write nothing: ids are serial, and a delete takes media the server must remove.
const waitForServer = async () => {}

// Native app, first build 0.1.0, calls `create`, `update` and `delete`.
export const ascentsMutatorDefs = {
  ascents: {
    create: defineMutator(ascentActionSchema, waitForServer),
    delete: defineMutator(removableRowArgs, waitForServer),
    update: defineMutator(updateAscentSchema, waitForServer),
  },
}
