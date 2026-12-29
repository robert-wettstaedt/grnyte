import { useMaterialColors } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import type { TileColors, TileKind } from './look'

/** Material's filled button for the main action, its tonal one for the others and the tonal toggle when on. */
export function useTileColors(): Record<TileKind, TileColors> {
  const colors = useMaterialColors({ seedColor: BRAND_COLORS.light.tint })
  return {
    main: { fill: colors.primary, ink: colors.onPrimary },
    on: { fill: colors.secondary, ink: colors.onSecondary },
    plain: { fill: colors.secondaryContainer, ink: colors.onSecondaryContainer },
  }
}
