import { canAddArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'

export interface Region {
  name: string
  nid: number
}

/**
 * Where an area at the top can go. `asked`: the region that the link or a refused write names. `line`: the one
 * region there is, which the form then names in place of a menu.
 */
export function regionChoice(regions: readonly Region[], access: readonly RegionAccess[], asked: number | undefined) {
  const options = regions.filter(({ nid }) => canAddArea(access, { regionFk: nid, type: 'area' }))
  // A link to a region that is not in the list preselects none: memberships arrive row by row.
  const preselected =
    asked == null ? (options.length === 1 ? options[0] : undefined) : options.find(({ nid }) => nid === asked)
  return {
    line: options.length === 1 ? preselected?.name : undefined,
    options,
    preselected: preselected?.nid,
  }
}
