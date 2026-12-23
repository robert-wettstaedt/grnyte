import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import type { ReactNode } from 'react'
import { StyleSheet, useColorScheme, View } from 'react-native'
import { useTheme } from '../../theme/useTheme'

export const ACTION_WEIGHT = '600'
export const CARD_RADIUS = 26
export const TEXT_SIZE = 15

/** What a toast is drawn on: Liquid Glass, or a plain card before iOS 26. Android has its own file. */
export function ToastSurface({ children }: { children: ReactNode }) {
  const { surface } = useTheme()
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  if (isLiquidGlassAvailable()) {
    // Tinted: the glass turns light over light content even in the dark scheme, and the text on it does not follow.
    return (
      <GlassView colorScheme={scheme} style={styles.card} tintColor={`${surface}e6`}>
        {children}
      </GlassView>
    )
  }
  return <View style={[styles.card, styles.shadow, { backgroundColor: surface }]}>{children}</View>
}

export function useToastColors() {
  const { text, tint } = useTheme()
  return { action: tint, text }
}

const styles = StyleSheet.create({
  card: { borderRadius: CARD_RADIUS },
  shadow: { shadowOffset: { height: 4, width: 0 }, shadowOpacity: 0.2, shadowRadius: 12 },
})
