import type { SymbolIconName } from '@grnyte/shared/theme/icons'
import { m } from '../../paraglide/messages'
import type { ActionScreen, MenuEntry } from './entries'

/** What the menu holds: what a role allows, and sharing, which everyone may. */
export type MenuAction = 'share' | MenuEntry
type MenuItem = { destructive?: true; icon: SymbolIconName; label: string }

const ITEMS: Record<Exclude<MenuAction, 'delete'>, { icon: SymbolIconName; label: () => string }> = {
  'add-parking': { icon: 'parking', label: m.areas_addParkingLocation },
  edit: { icon: 'edit', label: m.common_edit },
  'edit-line': { icon: 'route', label: m.topos_editLine },
  'edit-topos': { icon: 'image', label: m.topos_editTopos },
  merge: { icon: 'merge', label: m.merges_mergeInto },
  move: { icon: 'folder-input', label: m.moves_moveTo },
  'move-on-map': { icon: 'map-pin', label: m.blocks_move },
  'reorder-blocks': { icon: 'arrow-up-down', label: m.blocks_order_title },
  report: { icon: 'flag', label: m.reports_entry },
  share: { icon: 'share', label: m.share_share },
}

const DELETE_LABELS: Record<ActionScreen, () => string> = {
  area: m.areas_delete,
  block: m.blocks_delete,
  parking: m.parking_delete,
  route: m.routes_delete,
  sector: m.areas_delete,
}

/** How the more menu draws an entry. */
export const menuItem = (entry: MenuAction, screen: ActionScreen): MenuItem =>
  entry === 'delete'
    ? { destructive: true, icon: 'trash', label: DELETE_LABELS[screen]() }
    : { icon: ITEMS[entry].icon, label: ITEMS[entry].label() }

const groupOf = (entry: MenuAction) => (entry === 'share' ? 0 : entry === 'delete' || entry === 'report' ? 2 : 1)

export const menuGroups = (entries: MenuAction[]) =>
  [0, 1, 2].map((group) => entries.filter((entry) => groupOf(entry) === group)).filter((group) => group.length > 0)
