import {
  canDeleteCreatedRow,
  checkRegionPermission,
  REGION_PERMISSION_EDIT,
  type RegionAccess,
} from '#entities/membership/region/permissions'

/** The block's region is what governs who may change it. */
type BlockPermissionTarget = { regionFk: number }

export const canDeleteBlock = canDeleteCreatedRow

export function canEditBlock(userRegions: readonly RegionAccess[], block: BlockPermissionTarget): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], block.regionFk)
}
