import { useEffect } from 'react'
import { StyleSheet } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { LOGO_SIDE } from '../../auth/screens/welcome/place'
import { Logo } from '../../logo/Logo'
import { useTheme } from '../../theme/useTheme'
import { lightTime, opened, OVER } from './opening'

/** The splash's logo over the app: a light crosses it once, then it opens. The app below takes every touch. */
export function Takeover({
  onOver,
  wait,
}: {
  onOver: () => void
  /** In milliseconds, until the splash is gone. Without it, and as long, the logo stands as the splash shows it. */
  wait: number | undefined
}) {
  const colors = useTheme()
  const seconds = useSharedValue(0)
  const light = useDerivedValue(() => lightTime(seconds.get()))
  const ground = useAnimatedStyle(() => ({ opacity: opened(seconds.get()).opacity }))
  const logo = useAnimatedStyle(() => ({ transform: [{ scale: opened(seconds.get()).scale }] }))
  useEffect(() => {
    if (wait == null) return
    seconds.set(
      withDelay(
        wait,
        withTiming(OVER, { duration: OVER * 1000, easing: Easing.linear }, (finished) => {
          'worklet'
          if (finished) scheduleOnRN(onOver)
        }),
      ),
    )
  }, [onOver, seconds, wait])
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { alignItems: 'center', backgroundColor: colors.background, justifyContent: 'center' },
        ground,
      ]}
    >
      <Animated.View style={logo}>
        <Logo size={LOGO_SIDE} time={light} />
      </Animated.View>
    </Animated.View>
  )
}
