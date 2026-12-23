import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../theme/useTheme'

export const CARD_RADIUS = 4

/** Inverted, as Material's snackbar. shortcut: from the roles the theme has, until #1447 draws the native one. */
export function ToastSurface({ children }: { children: ReactNode }) {
  const { text } = useTheme()
  return <View style={{ backgroundColor: text, borderRadius: CARD_RADIUS, elevation: 6 }}>{children}</View>
}

export function useToastColors() {
  const { background, selected } = useTheme()
  return { action: selected, text: background }
}
