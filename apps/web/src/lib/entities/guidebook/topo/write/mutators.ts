import { removableIdArgs } from '$lib/entities/moderation/moderation/model/dto'
import { reorderToposSchema, saveTopoLinesSchema } from '@grnyte/shared/entities/guidebook/topo/schema'
import { defineMutator } from '@rocicorp/zero'
import { createTopoSchema, replaceTopoImageSchema } from '../model/dto'

// Validate and write nothing: ids are serial, storage is the server's, and the editor keeps its
// own unsaved state until the committed rows sync back.
const waitForServer = async () => {}

export const toposMutatorDefs = {
  topos: {
    create: defineMutator(createTopoSchema, waitForServer),
    delete: defineMutator(removableIdArgs, waitForServer),
    reorder: defineMutator(reorderToposSchema, waitForServer),
    replaceImage: defineMutator(replaceTopoImageSchema, waitForServer),
    saveLines: defineMutator(saveTopoLinesSchema, waitForServer),
  },
}
