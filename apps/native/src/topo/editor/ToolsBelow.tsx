import type { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../theme/useTheme'
import { FADE, useLayoutMotion } from '../../ui/motion/useLayoutMotion'

type Props = {
  children: ReactNode
  /** On a ground of its own, not straight on the black. */
  grounded: boolean
  maxHeight: number
  onHeight: (height: number) => void
}

/** The tools under the photo. Keyed by what they are: one fades out as the next comes. */
export function ToolsBelow({ children, grounded, maxHeight, onHeight }: Props) {
  const { bottom } = useSafeAreaInsets()
  const { surface } = useTheme()
  const { fadeOut } = useLayoutMotion()
  // Started once it is laid out: Android builds the Material controls first, and a fade from mounting was over by then.
  const shown = useSharedValue(fadeOut == null ? 1 : 0)
  const fading = useAnimatedStyle(() => ({ opacity: shown.get() }))
  return (
    <Animated.View
      exiting={fadeOut}
      onLayout={({ nativeEvent: { layout } }) => {
        onHeight(layout.height)
        shown.set(withTiming(1, { duration: FADE }))
      }}
      pointerEvents="box-none"
      style={[styles.below, { paddingBottom: Math.max(bottom, 8) }]}
    >
      {/* A view of its own: the fade out above would overwrite this opacity. */}
      <Animated.View style={[styles.tools, { maxHeight }, grounded && { backgroundColor: surface }, fading]}>
        {children}
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  below: { bottom: 0, left: 0, paddingHorizontal: 8, paddingTop: 8, position: 'absolute', right: 0 },
  tools: { alignSelf: 'center', borderRadius: 24, maxWidth: 480, overflow: 'hidden', width: '100%' },
})
