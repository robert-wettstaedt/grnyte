import type { FavoriteEntityType } from '@grnyte/shared/entities/logbook/favorite/schema'

/** Minimal favorite shape used to derive a user's favorited routes. */
export interface UserFavorite {
  routeId: number
}

/** A favorited entity of any type, for the profile's Favorites list. */
export interface UserFavoriteEntity {
  /** The row's own key, as a number: the columns are real foreign keys now, so nothing between
   *  here and the database needs to stringify and re-parse it. */
  entityId: number
  entityType: FavoriteEntityType
}
