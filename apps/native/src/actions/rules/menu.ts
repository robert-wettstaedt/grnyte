import type { SymbolIconName } from '@grnyte/shared/theme/icons'
import { m } from '../../paraglide/messages'
import type { ActionScreen, MenuEntry } from './entries'

type MenuItem = { destructive?: true; icon: SymbolIconName; label: string }

const ITEMS: Record<Exclude<MenuEntry, 'delete'>, { icon: SymbolIconName; label: () => string }> = {
  'add-parking': { icon: 'parking', label: m.areas_addParkingLocation },
  edit: { icon: 'edit', label: m.common_edit },
  'edit-line': { icon: 'route', label: m.topos_editLine },
  'edit-topos': { icon: 'image', label: m.topos_editTopos },
  merge: { icon: 'merge', label: m.merges_mergeInto },
  move: { icon: 'folder-input', label: m.moves_moveTo },
  'move-on-map': { icon: 'map-pin', label: m.blocks_move },
  'reorder-blocks': { icon: 'arrow-up-down', label: m.blocks_order_title },
  report: { icon: 'flag', label: m.reports_entry },
}

const DELETE_LABELS: Record<ActionScreen, () => string> = {
  area: m.areas_delete,
  block: m.blocks_delete,
  parking: m.parking_delete,
  route: m.routes_delete,
  sector: m.areas_delete,
}

/** How the more menu draws an entry. */
export const menuItem = (entry: MenuEntry, screen: ActionScreen): MenuItem =>
  entry === 'delete'
    ? { destructive: true, icon: 'trash', label: DELETE_LABELS[screen]() }
    : { icon: ITEMS[entry].icon, label: ITEMS[entry].label() }

const isLast = (entry: MenuEntry) => entry === 'delete' || entry === 'report'

/** The entries in the groups the menu shows: deleting and reporting stand apart. No group is empty. */
export const menuGroups = (entries: MenuEntry[]) =>
  [entries.filter((entry) => !isLast(entry)), entries.filter(isLast)].filter((group) => group.length > 0)
