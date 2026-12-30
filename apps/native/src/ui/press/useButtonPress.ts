import { Platform } from 'react-native'
import { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { useReducedMotion } from '../../loading/reducedMotion'
import { usePressEffect, type PressOptions } from './usePressEffect'

interface Options extends PressOptions {
  /** What stays of it on iOS while it is pressed. 1 on glass, which answers by itself. */
  dim?: number
}

const IOS = Platform.OS === 'ios'
/** Apple's Maps takes about 2 %, which a quick tap would hardly show. */
const SHRINK = 0.03
// `useButtonPress` reads the setting itself, because the library only knows it from the start of the app.
const IN = { duration: 120, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }
const OUT = { ...IN, duration: 250 }

/** `usePressEffect` for a button. `look` is how it answers on iOS: pale and, without reduced motion, a little smaller. */
export function useButtonPress({ dim = 0.4, ...options }: Options = {}) {
  const { light, press } = usePressEffect(options)
  const still = useReducedMotion()
  const small = useSharedValue(0)
  const look = useAnimatedStyle(() =>
    IOS ? { opacity: 1 - light.get() * (1 - dim), transform: [{ scale: 1 - small.get() * SHRINK }] } : {},
  )
  if (!IOS || dim === 1) return { light, look, press, small }
  return {
    light,
    look,
    press: {
      ...press,
      onPressIn: () => {
        press.onPressIn()
        if (!still) small.set(withTiming(1, IN))
      },
      // Whatever the setting says by now, or a button held while it changes would stay small.
      onPressOut: () => {
        press.onPressOut()
        small.set(withTiming(0, OUT))
      },
    },
    small,
  }
}
