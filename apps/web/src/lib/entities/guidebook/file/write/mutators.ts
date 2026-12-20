import { defineMutator } from '@rocicorp/zero'
import { fileVisibilitySchema, removeFileSchema, videoSourceSchema } from '../model/dto'

const waitForServer = async () => {}

export const filesMutatorDefs = {
  files: {
    delete: defineMutator(removeFileSchema, waitForServer),
    setVideoSource: defineMutator(videoSourceSchema, waitForServer),
    setVisibility: defineMutator(fileVisibilitySchema, waitForServer),
  },
}
