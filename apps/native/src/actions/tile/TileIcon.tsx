import { Icon, type RowProps } from '@expo/ui'
import type { SymbolIconName } from '@grnyte/shared/theme/icons'
import { nativeIcon } from '../../icons/nativeIcon'

export interface TileIconProps {
  color: string
  icon: SymbolIconName
  modifiers?: RowProps['modifiers']
  selected?: boolean
  size: number
}

/** The icon of a tile, filled while the tile is on. Android has its own file. */
export function TileIcon({ icon, selected, ...props }: TileIconProps) {
  return <Icon {...props} name={nativeIcon(icon, selected)} />
}
