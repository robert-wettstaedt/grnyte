import { asCaller, defineServerMutator } from '$lib/sync/write/serverMutator.server'
import { favoriteSetArgs } from '@grnyte/shared/entities/logbook/favorite/schema'
import { setFavorite } from './favorite.server'

export const favoritesServerMutatorDefs = {
  favorites: {
    set: defineServerMutator(favoriteSetArgs, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => setFavorite(args, { db, user: ctx.user, userRegions: ctx.userRegions }))
    }),
  },
}
