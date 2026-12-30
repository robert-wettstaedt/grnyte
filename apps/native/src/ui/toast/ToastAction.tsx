import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { fade } from '../../actions/tile/switching/fade'
import { useReducedMotion } from '../../loading/reducedMotion'
import { MAX_TEXT_SCALE } from '../a11y/textScale'
import { PressableButton } from '../press/PressableButton'
import { ACTION_WEIGHT, TEXT_SIZE, useToastColors } from './surface'

/** A worded button on a toast, or on what is drawn like one. */
export function ToastAction({
  atOnce,
  busy = false,
  done,
  label,
  onPress,
  testID,
}: {
  /** On the toast itself, which nothing scrolls. */
  atOnce?: boolean
  busy?: boolean
  /** Takes the label's place while it is `shown`. The button is as wide as the longer of both. */
  done?: { label: string; shown: boolean }
  label: string
  onPress: () => void
  testID: string
}) {
  const { action } = useToastColors()
  const still = useReducedMotion()
  // At the end, so that the spare room of the shorter word does not widen the gap to the next button.
  const word = [styles.label, { color: action }, done && styles.end]
  return (
    <PressableButton
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      atOnce={atOnce}
      disabled={busy}
      onPress={onPress}
      ripple={{ color: action }}
      style={styles.action}
      testID={testID}
    >
      {/* The label keeps its room under the spinner, so the toast does not change its width. */}
      <View>
        <Animated.View style={[{ opacity: busy || done?.shown ? 0 : 1 }, done && fade('opacity', still)]}>
          <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={word}>
            {label}
          </Text>
        </Animated.View>
        {done && (
          <>
            <View style={styles.room}>
              <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={word}>
                {done.label}
              </Text>
            </View>
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: done.shown ? 1 : 0 }, fade('opacity', still)]}>
              <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={word}>
                {done.label}
              </Text>
            </Animated.View>
          </>
        )}
      </View>
      {busy ? <ActivityIndicator color={action} style={StyleSheet.absoluteFill} /> : null}
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  action: { borderRadius: 24, justifyContent: 'center', minHeight: 48, minWidth: 48, paddingHorizontal: 12 },
  end: { textAlign: 'right' },
  label: { fontSize: TEXT_SIZE, fontWeight: ACTION_WEIGHT, textAlign: 'center' },
  // Gives the button the width of the other word, and no height.
  room: { height: 0, overflow: 'hidden' },
})
