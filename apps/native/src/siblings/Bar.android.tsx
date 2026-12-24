import { useEffect, useState, type ReactNode } from 'react'
import { Animated } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSpring } from '../ui/motion/useSpring'

/** Longer than the fade, which has no fixed end. */
const FADED_MS = 600

/** The toolbar and the button beside it. It fades: the map sheet moves its content, and a slide would fight that. */
export function Bar({ children, shown }: { children: ReactNode; dark?: boolean; shown: boolean }) {
  const { bottom, left, right } = useSafeAreaInsets()
  const opacity = useSpring(Number(shown))
  const present = usePresent(shown)

  return (
    <Animated.View
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      pointerEvents={shown ? 'box-none' : 'none'}
      style={{
        bottom: bottom + 16,
        // Not unmounted: Compose would build the buttons anew, visibly, when the bar returns.
        display: present ? 'flex' : 'none',
        flexDirection: 'row',
        gap: 8,
        left: left + 16,
        opacity,
        position: 'absolute',
        right: right + 16,
      }}
    >
      {children}
    </Animated.View>
  )
}

/** Stays true until the fade is over. An invisible button would still take a keyboard's focus and its Enter. */
function usePresent(shown: boolean) {
  const [faded, setFaded] = useState(!shown)
  useEffect(() => {
    const timer = setTimeout(() => setFaded(!shown), shown ? 0 : FADED_MS)
    return () => clearTimeout(timer)
  }, [shown])
  return shown || !faded
}
