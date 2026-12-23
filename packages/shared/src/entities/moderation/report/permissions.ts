import {
  checkRegionPermission,
  REGION_PERMISSION_READ,
  type RegionAccess,
} from '#entities/membership/region/permissions'
import { canModerate } from '#entities/moderation/moderation/permissions'

/** A member or maintainer, on someone else's content. An admin removes instead. */
export function canReport(
  userRegions: readonly RegionAccess[],
  userFk: number | undefined,
  target: { authorFk: null | number | undefined; regionFk: number },
): boolean {
  return (
    target.authorFk !== userFk &&
    !canModerate(userRegions, target.regionFk) &&
    checkRegionPermission(userRegions, [REGION_PERMISSION_READ], target.regionFk)
  )
}
