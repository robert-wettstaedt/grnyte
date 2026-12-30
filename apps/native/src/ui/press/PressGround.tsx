import { StyleSheet } from 'react-native'
import Animated, { useAnimatedStyle, type LinearTransition, type SharedValue } from 'react-native-reanimated'
import { useTheme } from '../../theme/useTheme'

interface Props {
  /** The motion of a row that changes its height, or the ground would have the new height at once. */
  layout?: LinearTransition
  /** From `usePressEffect`. */
  light: SharedValue<number>
}

/** The ground of a pressed row on iOS, before its content. Android draws a ripple instead. */
export function PressGround({ layout, light }: Props) {
  const { selected } = useTheme()
  const lit = useAnimatedStyle(() => ({ opacity: light.get() }))
  return (
    <Animated.View
      layout={layout}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: selected }, lit]}
    />
  )
}
