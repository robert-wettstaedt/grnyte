import type { ReactNode } from 'react'
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import Animated from 'react-native-reanimated'
import { onNextFrame } from './onNextFrame'
import { useButtonPress } from './useButtonPress'
import { ROUND, type Ripple } from './usePressEffect'

interface Props extends Omit<
  PressableProps,
  'android_ripple' | 'children' | 'onPressIn' | 'onPressOut' | 'pointerEvents' | 'style' | 'unstable_pressDelay'
> {
  /** For a button that nothing scrolls under. */
  atOnce?: boolean
  children: ReactNode
  /** What stays of it on iOS while it is pressed. 1 on glass, which answers by itself. */
  dim?: number
  ripple?: Ripple
  /** A lone icon: Android's ripple is a circle around it, not the button's own shape. */
  round?: boolean
  /** Its round corners clip the ripple. A color that changes with an animation belongs on a view around it. */
  style?: StyleProp<ViewStyle>
}

const ANDROID = Platform.OS === 'android'
const Button = Animated.createAnimatedComponent(Pressable)

/** A button, photo or avatar drawn by the app, that answers a press as the system's do. For a row see `PressableRow`. */
export function PressableButton({ atOnce, children, dim, onPress, ripple, round, style, ...props }: Props) {
  const { look, press } = useButtonPress({ atOnce, dim, ripple: round ? { ...ripple, ...ROUND } : ripple })
  return (
    <Button
      {...props}
      {...press}
      onPress={onNextFrame(onPress)}
      style={[style, ANDROID && !round && styles.clipped, look]}
    >
      {children}
      {/* As in `PressableRow`. */}
      {ANDROID && <View collapsable={false} style={StyleSheet.absoluteFill} />}
    </Button>
  )
}

const styles = StyleSheet.create({ clipped: { overflow: 'hidden' } })
