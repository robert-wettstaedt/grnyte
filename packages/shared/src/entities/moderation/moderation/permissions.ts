import {
  checkRegionPermission,
  REGION_PERMISSION_DELETE,
  type RegionAccess,
} from '#entities/membership/region/permissions'

export function canModerate(userRegions: readonly RegionAccess[], regionFk: number): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_DELETE], regionFk)
}

/** Not offered for your own ascent, media or comment. */
export function offersRemovalChoice(userRegions: readonly RegionAccess[], regionFk: number, ownLeaf = false): boolean {
  return !ownLeaf && canModerate(userRegions, regionFk)
}
