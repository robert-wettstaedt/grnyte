import { removableRowArgs } from '$lib/entities/moderation/dto'
import { defineMutator } from '@rocicorp/zero'
import {
  blockPinSchema,
  createBlockSchema,
  mergeBlocksSchema,
  moveBlocksSchema,
  reorderBlocksSchema,
  restoreBlockSchema,
  setBlockLocationSchema,
  updateBlockSchema,
} from './dto'

// Each validates and writes nothing: forms, creates and deletes wait for the server (ids are serial),
// and a reorder or a pin is answered by the server's rows rather than drawn first.
const waitForServer = async () => {}

export const blocksMutatorDefs = {
  blocks: {
    create: defineMutator(createBlockSchema, waitForServer),
    delete: defineMutator(removableRowArgs, waitForServer),
    estimateLocation: defineMutator(blockPinSchema, waitForServer),
    merge: defineMutator(mergeBlocksSchema, waitForServer),
    move: defineMutator(moveBlocksSchema, waitForServer),
    reorder: defineMutator(reorderBlocksSchema, waitForServer),
    restore: defineMutator(restoreBlockSchema, waitForServer),
    setLocation: defineMutator(setBlockLocationSchema, waitForServer),
    update: defineMutator(updateBlockSchema, waitForServer),
  },
}
