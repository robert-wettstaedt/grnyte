import { useEffect, type ReactNode } from 'react'
import { Animated, useAnimatedValue } from 'react-native'
import { useReducedMotion } from '../../loading/reducedMotion'
import { springTo } from './useSpring'
import { useSwipe } from './useSwipe'

/** Slides its child in from `from` dp away, and back out once `leaving`. It never fades: Liquid Glass breaks under an opacity. */
export function Slide({
  children,
  from,
  id,
  leaving,
  onGone,
  onSwipe,
}: {
  children: ReactNode
  from: number
  id: number
  leaving: boolean
  onGone: (id: number) => void
  /** A finger can pull it down and out, and this is told when it does. */
  onSwipe?: () => void
}) {
  const place = useAnimatedValue(from)
  const still = useReducedMotion()
  // Once it leaves, a finger still on it must not stop the slide out.
  const swipe = useSwipe(place, leaving ? undefined : onSwipe, still)

  useEffect(() => {
    // Half a dp is out of sight, and React Native's own threshold ends a slide after a second.
    const slide = springTo(place, leaving ? from : 0, still, { rest: 0.5, velocity: leaving ? swipe.speed() : 0 })
    slide.start(({ finished }) => {
      if (finished && leaving) onGone(id)
    })
  }, [from, id, leaving, onGone, place, still, swipe])

  return (
    <Animated.View
      {...swipe.handlers}
      accessibilityElementsHidden={leaving}
      importantForAccessibility={leaving ? 'no-hide-descendants' : 'auto'}
      onLayout={swipe.onLayout}
      pointerEvents={leaving ? 'none' : 'box-none'}
      style={{ transform: [{ translateY: place }] }}
    >
      {children}
    </Animated.View>
  )
}
