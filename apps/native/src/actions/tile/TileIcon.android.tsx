import { Icon } from '@expo/ui'
import { Box } from '@expo/ui/jetpack-compose'
import { alpha } from '@expo/ui/jetpack-compose/modifiers'
import { nativeIcon } from '../../icons/nativeIcon'
import type { TileIconProps } from './TileIcon'

/** As `TileIcon.tsx`. Compose loads an icon anew when its name changes and shows nothing meanwhile, so a tile that
 *  switches holds both. */
export function TileIcon({ icon, modifiers = [], selected, ...props }: TileIconProps) {
  if (selected === undefined) return <Icon {...props} modifiers={modifiers} name={nativeIcon(icon)} />
  return (
    <Box contentAlignment="center">
      {[false, true].map((filled) => (
        <Icon
          {...props}
          key={String(filled)}
          modifiers={[...modifiers, alpha(filled === selected ? 1 : 0)]}
          name={nativeIcon(icon, filled)}
        />
      ))}
    </Box>
  )
}
