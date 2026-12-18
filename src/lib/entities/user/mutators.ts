import { defineMutator } from '@rocicorp/zero'
import { updateUsernameSchema, userSettingsSchema } from './dto'

const waitForServer = async () => {}

export const usersMutatorDefs = {
  users: {
    updateSettings: defineMutator(userSettingsSchema, waitForServer),
    updateUsername: defineMutator(updateUsernameSchema, waitForServer),
  },
}
