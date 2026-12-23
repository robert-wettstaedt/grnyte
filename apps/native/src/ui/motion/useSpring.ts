import { useEffect } from 'react'
import { Animated, useAnimatedValue } from 'react-native'
import { useReducedMotion } from '../../loading/reducedMotion'

/** Seconds until it is about there: a spring has no fixed end. */
const RESPONSE = 0.4
/** Damped just enough to never pass its target. */
const SOFT = { damping: (4 * Math.PI) / RESPONSE, mass: 1, stiffness: ((2 * Math.PI) / RESPONSE) ** 2 }

/**
 * Starts `value` towards `target` from wherever it is now, or puts it there with reduced motion. `velocity` is per
 * second, and `rest` how near and how slow counts as there.
 */
export const springTo = (
  value: Animated.Value,
  target: number,
  still: boolean,
  { rest, velocity }: { rest?: number; velocity?: number } = {},
) =>
  still
    ? Animated.timing(value, { duration: 0, toValue: target, useNativeDriver: true })
    : Animated.spring(value, {
        ...SOFT,
        restDisplacementThreshold: rest,
        restSpeedThreshold: rest,
        toValue: target,
        useNativeDriver: true,
        velocity,
      })

/** A value that follows `target`. It starts there, so nothing moves on the first render. */
export function useSpring(target: number) {
  const value = useAnimatedValue(target)
  const still = useReducedMotion()
  useEffect(() => {
    springTo(value, target, still).start()
  }, [still, target, value])
  return value
}
