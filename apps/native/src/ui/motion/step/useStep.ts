import { useEffect } from 'react'
import type { ScrollViewInstance } from 'react-native'
import { useScrollOffset, useSharedValue, type AnimatedRef } from 'react-native-reanimated'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { stepMotion, type Taken } from './stepMotion'
import { travelOf, type Axis, type Direction } from './travel'

/**
 * A step to a sibling on the same page. Call `take` before the content changes, and give `motion` to what `Stepped`
 * draws. `list` is what scrolls it, and goes back to `top`. `axis` is the way the content travels, down the page
 * if left out. A take holds until the next one or `drop`.
 */
export function useStep(list?: AnimatedRef<ScrollViewInstance>, axis: Axis = 'y') {
  const still = useReducedMotion()
  const taken = useSharedValue<Taken | undefined>(undefined)
  // NaN until it first scrolls: the hook hears of the offset only then.
  const offset = useScrollOffset(list, useSharedValue(Number.NaN))
  // A list that is mounted again, as after an error, is at its top and had no step yet.
  useEffect(
    () =>
      list?.observe(() => {
        offset.set(Number.NaN)
        taken.set(undefined)
      }),
    [list, offset, taken],
  )
  return {
    drop: () => taken.set(undefined),
    motion: stepMotion(taken, list && { list, offset }, axis),
    take: (direction: Direction, top = 0) => taken.set({ top, travel: travelOf(direction, still) }),
  }
}
