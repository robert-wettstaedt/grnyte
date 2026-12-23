import { useMaterialColors } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import type { ReactNode } from 'react'
import { View } from 'react-native'

export const ACTION_WEIGHT = '500'
export const CARD_RADIUS = 4
export const TEXT_SIZE = 14

/** Inverted, as Material's snackbar, for a card with more on it than a snackbar holds. */
export function ToastSurface({ children }: { children: ReactNode }) {
  const { inverseSurface } = useMaterialColors({ seedColor: BRAND_COLORS.light.tint })
  return <View style={{ backgroundColor: inverseSurface, borderRadius: CARD_RADIUS, elevation: 6 }}>{children}</View>
}

export function useToastColors() {
  const { inverseOnSurface, inversePrimary } = useMaterialColors({ seedColor: BRAND_COLORS.light.tint })
  return { action: inversePrimary, text: inverseOnSurface }
}
