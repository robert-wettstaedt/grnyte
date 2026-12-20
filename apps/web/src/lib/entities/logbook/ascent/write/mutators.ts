import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import { defineMutator } from '@rocicorp/zero'
import { ascentActionSchema, updateAscentSchema } from '../model/dto'

// Validate and write nothing: ids are serial, and a delete takes media the server must remove.
const waitForServer = async () => {}

export const ascentsMutatorDefs = {
  ascents: {
    create: defineMutator(ascentActionSchema, waitForServer),
    delete: defineMutator(removableRowArgs, waitForServer),
    update: defineMutator(updateAscentSchema, waitForServer),
  },
}
