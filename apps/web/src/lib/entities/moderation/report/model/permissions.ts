import { checkRegionPermission, REGION_PERMISSION_READ } from '$lib/auth/session'
import type { UserRegion } from '$lib/entities/membership/region/model/dto'
import { canModerate } from '$lib/entities/moderation/moderation/model/permissions'

/** A member or maintainer, on someone else's content. An admin removes instead. */
export function canReport(
  userRegions: UserRegion[],
  userFk: number | undefined,
  target: { authorFk: null | number | undefined; regionFk: number },
): boolean {
  return (
    target.authorFk !== userFk &&
    !canModerate(userRegions, target.regionFk) &&
    checkRegionPermission(userRegions, [REGION_PERMISSION_READ], target.regionFk)
  )
}
