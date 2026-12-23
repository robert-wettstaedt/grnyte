import {
  canDeleteCreatedRow,
  checkRegionPermission,
  REGION_PERMISSION_EDIT,
  type RegionAccess,
} from '#entities/membership/region/permissions'

/** The route's (or its block's) region is what governs who may change it. */
type RoutePermissionTarget = { regionFk: number }

export function canAddRoute(userRegions: readonly RegionAccess[], block: RoutePermissionTarget): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], block.regionFk)
}

export const canDeleteRoute = canDeleteCreatedRow

/**
 * Editing a route's own fields requires EDIT. The routes UPDATE policy additionally grants
 * READ, but only so a member logging an ascent can have their grade/rating opinion folded
 * into the route's community values (see recalcUserGradeAndRating): not to edit route content.
 */
export function canEditRoute(userRegions: readonly RegionAccess[], route: RoutePermissionTarget): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], route.regionFk)
}
