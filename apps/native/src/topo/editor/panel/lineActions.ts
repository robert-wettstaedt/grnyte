import type { SymbolIconName } from '@grnyte/shared/theme/icons'
import { m } from '../../../paraglide/messages'

export interface LineAction {
  destructive?: true
  icon: SymbolIconName
  label: string
  onPress: () => void
}

/** What the menu of a line holds. Not everyone may edit its route. */
export const lineActions = (onRemove: () => void, onEditRoute: (() => void) | undefined): LineAction[] => [
  ...(onEditRoute == null ? [] : [{ icon: 'edit', label: m.topos_editRoute(), onPress: onEditRoute } as const]),
  { destructive: true, icon: 'trash', label: m.topos_removeLine(), onPress: onRemove },
]
