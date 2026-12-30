import { useState } from 'react'
import { Platform } from 'react-native'
import { Easing, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { useTheme } from '../../theme/useTheme'

/** Milliseconds until a finger that stays is a press and no scroll, Android's own tap timeout. A shorter tap shows on release. */
const DELAY = 100
/** Nothing moves, so it fades with reduced motion too. */
const FADE = { duration: 350, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }

/**
 * How a press shows: `press` are the props for the `Pressable`, with Android's ripple in them, and `light` goes to 1 at
 * once and fades to 0 after the finger has gone, for what iOS draws from it (`PressGround`). Only the row's shell renders anew.
 */
export function usePressEffect() {
  const { text } = useTheme()
  const light = useSharedValue(0)
  const [lit, setLit] = useState(false)
  return {
    light,
    press: {
      // Over the content, as Material's state layer: only there do the view's own round corners clip it.
      android_ripple: { alpha: 0.1, color: text, foreground: true },
      onPressIn: () => {
        setLit(true)
        if (Platform.OS === 'ios') light.set(1)
      },
      onPressOut: () => {
        setLit(false)
        if (Platform.OS === 'ios') light.set(withTiming(0, FADE))
      },
      // A touch right after a tap cancels the tap's `onPressOut`. Without a delay it is a press, which sends its own.
      unstable_pressDelay: lit ? 0 : DELAY,
    },
  }
}
