import { useEffect, type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { ROW_SPRING } from '../../../ui/motion/useLayoutMotion'

interface Props {
  children: ReactNode
  /** The room behind it, none for the one at the edge. */
  gap: number
  /** Joined after the strip was drawn: it widens from nothing. */
  grows: boolean
  id: string
  leaving: boolean
  onGone: (id: string) => void
  width: number
}

/**
 * The place of one photo in the strip. Its width springs, from nothing and to nothing, so the ones behind it move
 * along: a layout transition would move only this frame, and a leaving view is out of the row at once.
 */
// fallow-ignore-next-line complexity -- motion that only a device shows, no Node test reaches it
export function StripTile({ children, gap, grows, id, leaving, onGone, width }: Props) {
  const still = useReducedMotion()
  const there = leaving ? 0 : 1
  const start = grows ? 0 : there
  const behind = useSharedValue(gap * start)
  const size = useSharedValue(width * start)
  const light = useSharedValue(start)

  useEffect(() => {
    const gone = (finished?: boolean) => {
      'worklet'
      if (finished && there === 0) scheduleOnRN(onGone, id)
    }
    const to = (value: number) => (still ? value : withSpring(value, ROW_SPRING))
    behind.set(to(gap * there))
    light.set(to(there))
    size.set(still ? width * there : withSpring(width * there, ROW_SPRING, gone))
    if (still && there === 0) onGone(id)
  }, [behind, gap, id, light, onGone, size, still, there, width])

  const frame = useAnimatedStyle(() => ({ opacity: light.get(), width: size.get() + behind.get() }))
  const picture = useAnimatedStyle(() => ({ right: behind.get() }))
  return (
    <Animated.View
      accessibilityElementsHidden={leaving}
      importantForAccessibility={leaving ? 'no-hide-descendants' : 'auto'}
      pointerEvents={leaving ? 'none' : 'auto'}
      style={[styles.frame, frame]}
    >
      <Animated.View style={[styles.picture, picture]}>{children}</Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  picture: { bottom: 0, left: 0, position: 'absolute', top: 0 },
})
