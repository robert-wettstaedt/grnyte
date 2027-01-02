import { removableRowArgs } from '$lib/entities/moderation/moderation/model/dto'
import {
  blockGeolocationSchema,
  createBlockSchema,
  mergeBlocksSchema,
  moveBlocksSchema,
  reorderBlocksSchema,
  setBlockGeolocationSchema,
  updateBlockSchema,
} from '@grnyte/shared/entities/guidebook/block/schema'
import { defineMutator } from '@rocicorp/zero'
import { restoreBlockSchema } from '../model/dto'

// Each validates and writes nothing: forms, creates and deletes wait for the server (ids are serial),
// and a reorder or a pin is answered by the server's rows rather than drawn first.
const waitForServer = async () => {}

// Native app, first build 0.1.0, calls `merge`, `move` and `update`.
export const blocksMutatorDefs = {
  blocks: {
    create: defineMutator(createBlockSchema, waitForServer),
    delete: defineMutator(removableRowArgs, waitForServer),
    estimateGeolocation: defineMutator(blockGeolocationSchema, waitForServer),
    /** @deprecated Use `estimateGeolocation`; kept one release for open tabs. */
    estimateLocation: defineMutator(blockGeolocationSchema, waitForServer),
    merge: defineMutator(mergeBlocksSchema, waitForServer),
    move: defineMutator(moveBlocksSchema, waitForServer),
    reorder: defineMutator(reorderBlocksSchema, waitForServer),
    restore: defineMutator(restoreBlockSchema, waitForServer),
    setGeolocation: defineMutator(setBlockGeolocationSchema, waitForServer),
    /** @deprecated Use `setGeolocation`; kept one release for open tabs. */
    setLocation: defineMutator(setBlockGeolocationSchema, waitForServer),
    update: defineMutator(updateBlockSchema, waitForServer),
  },
}
