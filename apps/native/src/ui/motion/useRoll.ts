import { FadeInDown, FadeInUp, FadeOut } from 'react-native-reanimated'
import { useBefore } from './useBefore'

/** How far it travels as it rolls. */
const ROLL = 10
const WAYS = { down: { from: -ROLL, In: FadeInUp }, up: { from: ROLL, In: FadeInDown } }

/**
 * What a view keyed by `count` takes to roll in the way the count went, up or down. The one it replaces fades where it
 * is: it was last drawn before the way was known. Not with reduced motion.
 */
export function useRoll(count: number | undefined) {
  const before = useBefore(count)
  const exiting = FadeOut.duration(150)
  if (before == null || count == null) return { exiting }
  const { from, In } = WAYS[before > count ? 'down' : 'up']
  return { entering: In.duration(200).withInitialValues({ transform: [{ translateY: from }] }), exiting }
}
