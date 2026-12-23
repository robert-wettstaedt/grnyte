import {
  checkRegionPermission,
  REGION_PERMISSION_EDIT,
  type RegionAccess,
} from '#entities/membership/region/permissions'

/** Gates entry to the topo editor and every in-editor line/photo edit: region EDIT. */
export function canEditTopo(userRegions: readonly RegionAccess[], target: { regionFk: number }): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], target.regionFk)
}
