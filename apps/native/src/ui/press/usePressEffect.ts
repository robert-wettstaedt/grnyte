import { useState } from 'react'
import { Platform, type ColorValue } from 'react-native'
import { Easing, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { useTheme } from '../../theme/useTheme'

/** Milliseconds until a finger that stays is a press and no scroll, Android's own tap timeout. A shorter tap shows on release. */
export const DELAY = 100
/** Nothing moves, so it fades with reduced motion too. */
const FADE = { duration: 350, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }

export interface Ripple {
  /** Material's 10 % unless given. It comes on top of an alpha in the color. */
  alpha?: number
  borderless?: boolean
  /** That of the content. */
  color?: ColorValue
  foreground?: boolean
  radius?: number
}

/** Material's circle around a lone icon. */
export const ROUND: Ripple = { borderless: true, radius: 20 }

/** For a photo, where 10 % would not show. */
export const ON_PHOTO: Ripple = { alpha: 0.25, color: '#fff' }

export interface PressOptions {
  /** For what nothing scrolls under: without the wait that tells a scroll from a press. */
  atOnce?: boolean
  ripple?: Ripple
}

/**
 * How a press shows: `press` are the props for the `Pressable`, with Android's ripple in them, and `light` goes to 1 at
 * once and fades to 0 after the finger has gone, for what iOS draws from it (`PressGround`, `useButtonPress`). Only the row's shell renders anew.
 */
export function usePressEffect({ atOnce = false, ripple }: PressOptions = {}) {
  const { text } = useTheme()
  const light = useSharedValue(0)
  const [lit, setLit] = useState(false)
  return {
    light,
    press: {
      // Over the content, as Material's state layer: only there do the view's own round corners clip it.
      android_ripple: { alpha: 0.1, color: text, foreground: true, ...ripple },
      onPressIn: () => {
        setLit(true)
        if (Platform.OS === 'ios') light.set(1)
      },
      onPressOut: () => {
        setLit(false)
        if (Platform.OS === 'ios') light.set(withTiming(0, FADE))
      },
      // A touch right after a tap cancels the tap's `onPressOut`. Without a delay it is a press, which sends its own.
      unstable_pressDelay: atOnce || lit ? 0 : DELAY,
    },
  }
}
