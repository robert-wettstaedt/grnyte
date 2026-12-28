import { useEffect } from 'react'
import { Animated, useAnimatedValue } from 'react-native'
import { useReducedMotion } from '../loading/reducedMotion'
import { FADE } from '../ui/motion/useLayoutMotion'
import { useSpring } from '../ui/motion/useSpring'

/** The style of a bar that leaves over the bottom edge, `by` its height and gaps. With reduced motion it only fades. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on a phone
export function useAway(away: boolean, by: number) {
  const still = useReducedMotion()
  const translateY = useSpring(away && !still ? by : 0)
  const shown = away && still ? 0 : 1
  const opacity = useAnimatedValue(shown)
  useEffect(() => {
    Animated.timing(opacity, { duration: FADE, toValue: shown, useNativeDriver: true }).start()
  }, [opacity, shown])
  return { opacity, transform: [{ translateY }] }
}
