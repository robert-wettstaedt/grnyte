import {
  canAddParking,
  canDeleteArea,
  canDeleteParking,
  canEditArea,
} from '@grnyte/shared/entities/guidebook/area/permissions'
import { canDeleteBlock, canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
import { canDeleteRoute, canEditRoute } from '@grnyte/shared/entities/guidebook/route/permissions'
import { canEditTopo } from '@grnyte/shared/entities/guidebook/topo/permissions'
import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import { canReport } from '@grnyte/shared/entities/moderation/report/permissions'

export type ActionScreen = 'area' | 'block' | 'parking' | 'route' | 'sector'

export type MenuEntry =
  | 'add-parking'
  | 'delete'
  | 'edit'
  | 'edit-line'
  | 'edit-topos'
  | 'merge'
  | 'move'
  | 'move-on-map'
  | 'reorder-blocks'
  | 'report'

export type RowAction = 'directions' | 'save' | 'share' | 'show-on-map'

type Access = readonly RegionAccess[]
type Row = { createdBy: null | number; regionFk: number }

const PLACE_ROW: RowAction[] = ['directions', 'show-on-map', 'save', 'share']
const ROW_ACTIONS: Record<ActionScreen, RowAction[]> = {
  area: ['save', 'show-on-map', 'share'],
  block: PLACE_ROW,
  parking: ['directions', 'show-on-map', 'share'],
  route: PLACE_ROW,
  sector: PLACE_ROW,
}

/** The menu of an area or a sector. Adding an area or a block is the sibling pill's, not the menu's as in the PWA. */
export function areaMenu(
  access: Access,
  userId: number | undefined,
  area: Row & { blockCount: number; type: 'area' | 'sector' | null },
): MenuEntry[] {
  const canEdit = canEditArea(access, area)
  return granted([
    ['add-parking', canAddParking(access, area)],
    ['edit', canEdit],
    ['reorder-blocks', canEdit && area.blockCount > 1],
    ...shared(access, userId, area, canEdit, canDeleteArea(access, userId, area)),
  ])
}

export function blockMenu(access: Access, userId: number | undefined, block: Row): MenuEntry[] {
  const canEdit = canEditBlock(access, block)
  return granted([
    ['edit-topos', canEditTopo(access, block)],
    ['edit', canEdit],
    ['move-on-map', canEdit],
    ...shared(access, userId, block, canEdit, canDeleteBlock(access, userId, block)),
  ])
}

/** The action row, the same for every role. The first is the main button: Directions, or else Favorite. */
export function rowActions(screen: ActionScreen, possible: RowAction[]): RowAction[] {
  const row = ROW_ACTIONS[screen].filter((action) => possible.includes(action))
  const main = row.includes('directions') ? 'directions' : 'save'
  return [...row.filter((action) => action === main), ...row.filter((action) => action !== main)]
}

export const parkingMenu = (access: Access, parking: { regionFk: number }): MenuEntry[] =>
  granted([['delete', canDeleteParking(access, parking)]])

type Rule = [MenuEntry, boolean]

export function routeMenu(access: Access, userId: number | undefined, route: Row): MenuEntry[] {
  const canEdit = canEditRoute(access, route)
  return granted([
    ['edit', canEdit],
    ['edit-line', canEditTopo(access, route)],
    ...shared(access, userId, route, canEdit, canDeleteRoute(access, userId, route)),
  ])
}

const granted = (rules: Rule[]) => rules.filter(([, allowed]) => allowed).map(([entry]) => entry)

/** What every menu but parking's ends with. A merge retires the row, so it takes the delete right. */
const shared = (access: Access, userId: number | undefined, row: Row, canEdit: boolean, canDelete: boolean): Rule[] => [
  ['move', canEdit],
  ['merge', canDelete],
  ['delete', canDelete],
  ['report', canReport(access, userId, { authorFk: row.createdBy, regionFk: row.regionFk })],
]
