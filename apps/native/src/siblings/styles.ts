import { StyleSheet } from 'react-native'

/** The bar keeps its height, so its text grows only this far. */
export const MAX_TEXT_SCALE = 1.3

export const styles = StyleSheet.create({
  pressed: { opacity: 0.5 },
  text: { fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '600' },
})
