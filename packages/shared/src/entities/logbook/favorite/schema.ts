import * as z from '#forms/zod'

export type FavoriteEntityType = 'area' | 'block' | 'route'

/** The column that holds the object, per type: the client says type and id, the table has three nullable keys. */
export const FAVORITE_KEY = {
  area: 'areaFk',
  block: 'blockFk',
  route: 'routeFk',
} as const satisfies Record<FavoriteEntityType, string>

export const FAVORITE_TABLE = { area: 'areas', block: 'blocks', route: 'routes' } as const satisfies Record<
  FavoriteEntityType,
  string
>

/** The same three, as a list, so the zod enums are derived from the map rather than restating it. */
const FAVORITE_TYPES = Object.keys(FAVORITE_KEY) as [FavoriteEntityType, ...FavoriteEntityType[]]

/** What names one favorited thing. The id stays a number: taking a string and converting it once let 'abc' through. */
export const favoriteEntityArgs = z.object({
  entityId: z.int().check(z.positive()),
  entityType: z.enum(FAVORITE_TYPES),
})

/** `userId` only shapes the optimistic row; the server reads the caller from the token. */
export const favoriteSetArgs = z.extend(favoriteEntityArgs, {
  // A row made offline is named by its device uuid.
  entityId: z.union([z.int().check(z.positive()), z.uuid()]),
  saved: z.boolean(),
  userId: z.int(),
})
