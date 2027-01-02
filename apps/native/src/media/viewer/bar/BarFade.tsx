import { useEffect, type ReactNode } from 'react'
import { Animated, useAnimatedValue, type StyleProp, type ViewStyle } from 'react-native'

export const FADE_MS = 200
/** Behind a bar over a photo: keeps white on a bright one legible, the clock included. */
export const BAR_GROUND = { backgroundImage: 'linear-gradient(#000000b3, #00000099 88%, #00000000)', flex: 1 }
/** The same from below, under what lies on the lower edge. */
export const LOWER_SHADE = { backgroundImage: 'linear-gradient(#00000000, #00000099 35%, #000000b3)' }

type Props = { children?: ReactNode; shown: boolean; style?: StyleProp<ViewStyle> }

/** Fades from wherever it is now, with reduced motion too: nothing moves. Never around glass, which breaks under an opacity. */
export function BarFade({ children, shown, style }: Props) {
  const opacity = useAnimatedValue(shown ? 1 : 0)
  useEffect(() => {
    Animated.timing(opacity, { duration: FADE_MS, toValue: shown ? 1 : 0, useNativeDriver: true }).start()
  }, [opacity, shown])
  return (
    <Animated.View
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      pointerEvents={shown ? 'box-none' : 'none'}
      style={[style, { opacity }]}
    >
      {children}
    </Animated.View>
  )
}
