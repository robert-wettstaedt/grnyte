import { useColorScheme } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import { useRowGround } from '../../../ui/kind/rowGround'
import type { TileColors, TileKind } from './look'

/** A tile's ground and what stands on it. Android has its own file. */
export function useTileColors(): Record<TileKind, TileColors> {
  const { onTint, onTintWash, tint } = useTheme()
  const { backgroundColor } = useRowGround()
  const veil = useColorScheme() === 'dark' ? '33' : '1f'
  return {
    main: { fill: tint, ink: onTint },
    // Not `tint`: on glass it is too light to read.
    on: { fill: `${tint}${veil}`, ink: onTintWash },
    plain: { fill: backgroundColor, ink: onTintWash },
  }
}
