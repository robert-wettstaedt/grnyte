import { asCaller, defineServerMutator } from '$lib/sync/server/serverMutator.server'
import { favoriteSetArgs } from '../model/dto'
import { setFavorite } from './favorite.server'

export const favoritesServerMutatorDefs = {
  favorites: {
    set: defineServerMutator(favoriteSetArgs, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => setFavorite(args, { db, user: ctx.user, userRegions: ctx.userRegions }))
    }),
  },
}
