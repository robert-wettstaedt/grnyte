import { defineMutator } from '@rocicorp/zero'
import { updateUsernameSchema, userSettingsSchema } from '../model/dto'

const waitForServer = async () => {}

// Native app, first build 0.1.0, calls `updateSettings` with `contactLocale`, `gradingScale` and `unitSystem`.
export const usersMutatorDefs = {
  users: {
    updateSettings: defineMutator(userSettingsSchema, waitForServer),
    updateUsername: defineMutator(updateUsernameSchema, waitForServer),
  },
}
