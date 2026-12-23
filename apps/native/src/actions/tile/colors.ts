import { useColorScheme } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import type { TileColors, TileKind } from './look'

/** A tile's ground and what stands on it. Android has its own file. */
export function useTileColors(): Record<TileKind, TileColors> {
  const { fill, onTint, text, tint } = useTheme()
  // The strongest veil the count still stands out from at 4.5:1.
  const veil = useColorScheme() === 'dark' ? '33' : '1f'
  return {
    main: { fill: tint, ink: onTint },
    on: { fill: `${tint}${veil}`, ink: tint },
    plain: { fill, ink: text },
  }
}
