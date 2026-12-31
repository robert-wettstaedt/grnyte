import { use, useEffect, useState } from 'react'
import { Animated, type StyleProp, type ViewStyle } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { useReducedMotion } from './reducedMotion'
import { ShownContext } from './screen/LoadingScreen'

type Props = {
  /** Shows without the hold, where the box itself is there from the start. */
  atOnce?: boolean
  style?: StyleProp<ViewStyle>
  /** False once the content has arrived: a placeholder still in its hold then never shows. */
  waiting?: boolean
}

/** A placeholder stays unseen this long, so a section that answers sooner never shows one. */
export const HOLD_MS = 250

// One pulse for every placeholder, so a screen of them moves together. It runs while one is visible.
const pulse = new Animated.Value(1)
const beat = Animated.loop(
  Animated.sequence([
    Animated.timing(pulse, { duration: 1000, toValue: 0.6, useNativeDriver: true }),
    Animated.timing(pulse, { duration: 1000, toValue: 1, useNativeDriver: true }),
  ]),
  // The default starts every round from the value's first number, a jump.
  { iterations: -1, resetBeforeIteration: false },
)
let pulsing = 0

/** A box in place of content that is loading. It takes its space at once and shows after the hold. Size it with `style`. */
export function Placeholder({ atOnce = false, style, waiting = true }: Props) {
  const backgroundColor = useTheme().fill
  const still = useReducedMotion()
  const shown = use(ShownContext)
  const [visible, setVisible] = useState(atOnce)

  useEffect(() => {
    if (!waiting) return
    const hold = setTimeout(() => {
      shown()
      setVisible(true)
    }, HOLD_MS)
    return () => clearTimeout(hold)
  }, [shown, waiting])

  useEffect(() => {
    if (!visible || still) return
    if (pulsing++ === 0) {
      // A stopped loop starts again only after a reset.
      beat.reset()
      beat.start()
    }
    return () => {
      if (--pulsing === 0) beat.stop()
    }
  }, [still, visible])

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ backgroundColor, borderRadius: 6 }, style, { opacity: visible ? (still ? 1 : pulse) : 0 }]}
    />
  )
}
