import { defineMutator } from '@rocicorp/zero'
import { favoriteSetArgs } from '../model/dto'

const waitForServer = async () => {}

export const favoritesMutatorDefs = {
  favorites: {
    set: defineMutator(favoriteSetArgs, waitForServer),
  },
}
