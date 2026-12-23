import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native'
import { MAX_TEXT_SCALE } from '../a11y/textScale'
import { ACTION_WEIGHT, TEXT_SIZE, useToastColors } from './surface'

/** A worded button on a toast, or on what is drawn like one. */
export function ToastAction({
  busy = false,
  label,
  onPress,
  testID,
}: {
  busy?: boolean
  label: string
  onPress: () => void
  testID: string
}) {
  const { action } = useToastColors()
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      android_ripple={{ alpha: 0.1, color: action }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      testID={testID}
    >
      {/* The label keeps its room under the spinner, so the toast does not change its width. */}
      <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.label, { color: action, opacity: busy ? 0 : 1 }]}>
        {label}
      </Text>
      {busy ? <ActivityIndicator color={action} style={StyleSheet.absoluteFill} /> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  action: { justifyContent: 'center', minHeight: 48, minWidth: 48, paddingHorizontal: 12 },
  label: { fontSize: TEXT_SIZE, fontWeight: ACTION_WEIGHT, textAlign: 'center' },
  pressed: process.env.EXPO_OS === 'android' ? {} : { opacity: 0.6 },
})
