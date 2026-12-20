import { defineMutator } from '@rocicorp/zero'
import { favoriteSetArgs } from './dto'

const waitForServer = async () => {}

export const favoritesMutatorDefs = {
  favorites: {
    set: defineMutator(favoriteSetArgs, waitForServer),
  },
}
