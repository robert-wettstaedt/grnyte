import { formError } from '$lib/components/forms/validation/schemas'
import { areas, blocks, favorites, routes } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { byIdOrUuid } from '$lib/infra/remote/access/require.server'
import type { FavoriteEntityType } from '@grnyte/shared/entities/logbook/favorite/schema'
import { checkRegionPermission, REGION_PERMISSION_READ } from '@grnyte/shared/entities/membership/region/permissions'
import { error } from '@sveltejs/kit'
import { and, eq } from 'drizzle-orm'

/** Sets the caller's favorite for an entity to `saved`. */
export async function setFavorite(
  { entityId, entityType, saved }: { entityId: number | string; entityType: FavoriteEntityType; saved: boolean },
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
): Promise<void> {
  // regionFk is stamped from the entity, never the client: the favorites INSERT policy is
  // own-row only (no region predicate), so a submitted regionFk would go in unchecked.
  const columns = { deletedAt: true, id: true, regionFk: true } as const
  const notFound = formError(
    entityType === 'route' ? 'routes_notFound' : entityType === 'block' ? 'blocks_notFound' : 'areas_notFound',
  )
  const entity = await (entityType === 'route'
    ? db.query.routes.findFirst({ columns, where: byIdOrUuid(routes, entityId) })
    : entityType === 'block'
      ? db.query.blocks.findFirst({ columns, where: byIdOrUuid(blocks, entityId) })
      : db.query.areas.findFirst({ columns, where: byIdOrUuid(areas, entityId) }))

  // "No such row" and "not in a region you may read" are one and the same 404, deliberately. Only
  // RLS used to make the second half true: an entity in a foreign region came back
  // undefined here. With the check in the handler the refusal is ours, and it stays a 404 rather
  // than becoming a 403, because two statuses would make this command an existence oracle: a
  // stranger could walk the id space and learn exactly which routes, blocks and areas exist in
  // regions they cannot open. The favorite itself is own-row, so there is nothing else to say.
  if (entity == null || !checkRegionPermission(userRegions, [REGION_PERMISSION_READ], entity.regionFk)) {
    error(404, notFound)
  }

  const objectColumn =
    entityType === 'route' ? favorites.routeFk : entityType === 'block' ? favorites.blockFk : favorites.areaFk

  const existing = await db.query.favorites.findFirst({
    where: and(eq(favorites.userFk, user.id), eq(objectColumn, entity.id)),
  })

  if (saved === (existing != null)) {
    return
  }

  if (saved) {
    // The INSERT half only: removing a favorite whose entity has since died has to keep working.
    // Not an existence oracle: only a caller past the region-READ check above can reach this 404.
    if (entity.deletedAt != null) {
      error(404, notFound)
    }

    // `onConflictDoNothing` because this reads before it writes: two devices tapping Save at the
    // same moment both see nothing and both insert, and the unique index would turn the loser
    // into an error over a state it already agrees with.
    await db
      .insert(favorites)
      // Every column named, and the two the request did not ask for written as NULL rather than
      // left out: `favorites_one_object` counts what is set, so which of the three is which is
      // the whole shape of the row.
      .values({
        areaFk: entityType === 'area' ? entity.id : null,
        authUserFk: user.authUserFk,
        blockFk: entityType === 'block' ? entity.id : null,
        regionFk: entity.regionFk,
        routeFk: entityType === 'route' ? entity.id : null,
        userFk: user.id,
      })
      .onConflictDoNothing()

    return
  }

  await db.delete(favorites).where(eq(favorites.id, existing!.id))
}
