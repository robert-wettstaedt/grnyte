import { useState, type ReactNode } from 'react'
import { Animated } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSpring } from '../../../ui/motion/useSpring'
import { usePillRoom } from '../../../ui/pill/usePillRoom'
import { FIELD } from '../../place/surface'

const GAP = 8

/** Holds a row at the top of the map, and slides it off the screen while it is not `shown`. */
export function SlideAway({ children, shown }: { children: ReactNode; shown: boolean }) {
  const insets = useSafeAreaInsets()
  const [height, setHeight] = useState(0)
  usePillRoom(shown ? height + GAP : 0)
  const translateY = useSpring(shown ? 0 : -insets.top - 80)
  return (
    <Animated.View
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
      style={{
        ...FIELD,
        pointerEvents: shown ? 'auto' : 'none',
        position: 'absolute',
        top: insets.top + GAP,
        transform: [{ translateY }],
        zIndex: 1,
      }}
    >
      {children}
    </Animated.View>
  )
}
