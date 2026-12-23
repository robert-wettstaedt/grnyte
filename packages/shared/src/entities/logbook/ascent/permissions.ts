import {
  checkRegionPermission,
  REGION_PERMISSION_ADMIN,
  REGION_PERMISSION_READ,
  type RegionAccess,
} from '#entities/membership/region/permissions'

/** The climber may edit or delete their own ascent; region admins may edit anyone's (mirrors RLS). */
export function canEditAscent(
  userRegions: readonly RegionAccess[],
  userId: number | undefined,
  ascent: { createdBy: null | number; regionFk: number },
): boolean {
  return (
    checkRegionPermission(userRegions, [REGION_PERMISSION_ADMIN], ascent.regionFk) ||
    (userId != null && userId === ascent.createdBy)
  )
}

/** Any region member may log their own ascents (RLS: READ can insert ascents). */
export function canLogAscent(userRegions: readonly RegionAccess[], route: { regionFk: number }): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_READ], route.regionFk)
}
