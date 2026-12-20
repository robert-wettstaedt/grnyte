import { canDeleteCreatedRow, checkRegionPermission, REGION_PERMISSION_EDIT } from '$lib/auth/session'
import type { UserRegion } from '$lib/entities/membership/region/model/dto'

/** The block's region is what governs who may change it. */
type BlockPermissionTarget = { regionFk: number }

export const canDeleteBlock = canDeleteCreatedRow

export function canEditBlock(userRegions: UserRegion[], block: BlockPermissionTarget): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], block.regionFk)
}
