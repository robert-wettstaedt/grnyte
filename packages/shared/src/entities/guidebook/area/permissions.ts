import {
  canDeleteCreatedRow,
  checkRegionPermission,
  REGION_PERMISSION_DELETE,
  REGION_PERMISSION_EDIT,
  type RegionAccess,
} from '#entities/membership/region/permissions'

type AreaPermissionTarget = { regionFk: number; type: 'area' | 'sector' | null }

type ParkingPermissionTarget = { regionFk: number }

export function canAddArea(userRegions: readonly RegionAccess[], area: AreaPermissionTarget): boolean {
  return (
    (area.type == null || area.type === 'area') &&
    checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], area.regionFk)
  )
}

export function canAddBlock(userRegions: readonly RegionAccess[], area: AreaPermissionTarget): boolean {
  return (
    (area.type == null || area.type === 'sector') &&
    checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], area.regionFk)
  )
}

export function canAddParking(userRegions: readonly RegionAccess[], area: AreaPermissionTarget): boolean {
  return area.type === 'sector' && checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], area.regionFk)
}

export const canDeleteArea = canDeleteCreatedRow

export function canDeleteParking(userRegions: readonly RegionAccess[], area: ParkingPermissionTarget): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_DELETE], area.regionFk)
}

export function canEditArea(userRegions: readonly RegionAccess[], area: AreaPermissionTarget): boolean {
  return checkRegionPermission(userRegions, [REGION_PERMISSION_EDIT], area.regionFk)
}
