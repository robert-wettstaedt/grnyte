import { useEffect, type ReactNode } from 'react'
import { AccessibilityInfo, Animated, useAnimatedValue } from 'react-native'

const SLIDE_MS = 220

/** Slides its child in from `from` dp away, and back out once `leaving`. It never fades: Liquid Glass breaks under an opacity. */
export function Slide({
  children,
  from,
  id,
  leaving,
  onGone,
}: {
  children: ReactNode
  from: number
  id: number
  leaving: boolean
  onGone: (id: number) => void
}) {
  const place = useAnimatedValue(from)

  useEffect(() => {
    let live = true
    void AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (!live) return
      Animated.timing(place, {
        duration: still ? 0 : SLIDE_MS,
        toValue: leaving ? from : 0,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && leaving && live) onGone(id)
      })
    })
    return () => {
      live = false
    }
  }, [from, id, leaving, onGone, place])

  return (
    <Animated.View
      accessibilityElementsHidden={leaving}
      importantForAccessibility={leaving ? 'no-hide-descendants' : 'auto'}
      pointerEvents={leaving ? 'none' : 'box-none'}
      style={{ transform: [{ translateY: place }] }}
    >
      {children}
    </Animated.View>
  )
}
