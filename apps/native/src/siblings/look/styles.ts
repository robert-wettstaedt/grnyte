import { StyleSheet, useWindowDimensions } from 'react-native'
import { FLOATING_SHADOW } from '../../theme/shadow'

/** The bar keeps its height, so its text grows only this far. */
export const MAX_TEXT_SCALE = 1.3

export const styles = StyleSheet.create({
  floating: { borderRadius: 24, boxShadow: FLOATING_SHADOW },
  light: { color: '#fff' },
  pressed: { opacity: 0.5 },
  text: { fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '600' },
})

/** The same limit for Compose text, which has none of its own. */
export function useComposeText() {
  const { fontScale } = useWindowDimensions()
  const scale = Math.min(1, MAX_TEXT_SCALE / fontScale)
  return { fontSize: 14 * scale, fontWeight: '500', lineHeight: 20 * scale } as const
}
