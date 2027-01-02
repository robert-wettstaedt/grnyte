import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import Animated, { useAnimatedReaction, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { m } from '../../../../paraglide/messages'
import { getLocale } from '../../../../paraglide/runtime'
import { MAX_TEXT_SCALE } from '../../../../ui/a11y/textScale'
import { useLayoutMotion } from '../../../../ui/motion/useLayoutMotion'
import { PressableButton } from '../../../../ui/press/PressableButton'
import { ON_PHOTO } from '../../../../ui/press/usePressEffect'

const ONE_DIGIT = { maximumFractionDigits: 1, minimumFractionDigits: 1 }

/** How large the photo is. A press takes it back to fit, where the button goes. */
export function ZoomReset({ onPress, scale }: { onPress: () => void; scale: SharedValue<number> }) {
  const { fadeIn, fadeOut } = useLayoutMotion()
  // In tenths: it is drawn again only when the number it shows is another.
  const [tenths, setTenths] = useState(10)
  useAnimatedReaction(
    () => Math.round(scale.get() * 10),
    (now, was) => {
      if (now !== was) scheduleOnRN(setTenths, now)
    },
  )
  if (tenths === 10) return null
  const level = `${(tenths / 10).toLocaleString(getLocale(), ONE_DIGIT)}x`
  return (
    <Animated.View entering={fadeIn} exiting={fadeOut} style={styles.place}>
      <PressableButton
        accessibilityLabel={`${m.topos_resetZoom()}, ${level}`}
        accessibilityRole="button"
        atOnce
        onPress={onPress}
        ripple={ON_PHOTO}
        style={styles.button}
        testID="topoResetZoom"
      >
        <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.level}>
          {level}
        </Text>
      </PressableButton>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // On a photo or the black beside it, whatever the appearance.
  button: {
    alignItems: 'center',
    backgroundColor: '#3c3c3ccc',
    borderRadius: 24,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 14,
  },
  level: { color: '#fff', fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '600' },
  place: { bottom: 12, position: 'absolute', right: 12 },
})
