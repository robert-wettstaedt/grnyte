import { favoriteSetArgs } from '@grnyte/shared/entities/logbook/favorite/schema'
import { defineMutator } from '@rocicorp/zero'

const waitForServer = async () => {}

export const favoritesMutatorDefs = {
  favorites: {
    set: defineMutator(favoriteSetArgs, waitForServer),
  },
}
