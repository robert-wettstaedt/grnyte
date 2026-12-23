import en from '@grnyte/shared/messages/en'
import type { SymbolIconName } from '@grnyte/shared/theme/icons'
import type { ActionScreen, MenuEntry } from './entries'

type MenuItem = { destructive?: true; icon: SymbolIconName; label: string }

const ITEMS: Record<Exclude<MenuEntry, 'delete'>, MenuItem> = {
  'add-parking': { icon: 'parking', label: en.areas_addParkingLocation },
  edit: { icon: 'edit', label: en.common_edit },
  'edit-line': { icon: 'route', label: en.topos_editLine },
  'edit-topos': { icon: 'image', label: en.topos_editTopos },
  merge: { icon: 'merge', label: en.merges_mergeInto },
  move: { icon: 'folder-input', label: en.moves_moveTo },
  'move-on-map': { icon: 'map-pin', label: en.blocks_move },
  'reorder-blocks': { icon: 'arrow-up-down', label: en.blocks_order_title },
  report: { icon: 'flag', label: en.reports_entry },
}

const DELETE_LABELS: Record<ActionScreen, string> = {
  area: en.areas_delete,
  block: en.blocks_delete,
  parking: en.parking_delete,
  route: en.routes_delete,
  sector: en.areas_delete,
}

/** How the more menu draws an entry. */
export const menuItem = (entry: MenuEntry, screen: ActionScreen): MenuItem =>
  entry === 'delete' ? { destructive: true, icon: 'trash', label: DELETE_LABELS[screen] } : ITEMS[entry]

const isLast = (entry: MenuEntry) => entry === 'delete' || entry === 'report'

/** The entries in the groups the menu shows: deleting and reporting stand apart. No group is empty. */
export const menuGroups = (entries: MenuEntry[]) =>
  [entries.filter((entry) => !isLast(entry)), entries.filter(isLast)].filter((group) => group.length > 0)
