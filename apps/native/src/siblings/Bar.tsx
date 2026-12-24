import { GlassView } from 'expo-glass-effect'
import type { ReactNode } from 'react'
import { Animated, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReducedMotion } from '../loading/reducedMotion'
import { useSpring } from '../ui/motion/useSpring'
import { useGlass } from './useGlass'

const HEIGHT = 48
const GAP = 24

type Props = {
  /** Full width for the steps and the action together. One of them alone has a bar of its own size, on its side. */
  alignSelf: 'flex-end' | 'flex-start' | 'stretch'
  children: ReactNode
  /** Over a photo, whatever the appearance. */
  dark?: boolean
  shown: boolean
}

/** How long the glass takes to form or go, in seconds. */
const FORMS = 0.25

/** Glass at the bottom of the parent. The glass forms and goes by its own effect, since it breaks under an opacity; only what is on it fades. */
export function Bar({ alignSelf, children, dark, shown }: Props) {
  const glass = useGlass(dark)
  const { left, right } = useSafeAreaInsets()
  const opacity = useSpring(Number(shown))
  const still = useReducedMotion()
  const padding = { paddingLeft: Math.max(20, left), paddingRight: Math.max(20, right) }

  return (
    <Animated.View
      accessibilityElementsHidden={!shown}
      pointerEvents={shown ? 'box-none' : 'none'}
      style={[styles.place, padding]}
    >
      <GlassView
        {...glass}
        glassEffectStyle={{ animate: !still, animationDuration: FORMS, style: shown ? 'regular' : 'none' }}
        isInteractive
        style={[styles.bar, { alignSelf }]}
      >
        <Animated.View style={[styles.content, alignSelf === 'stretch' && styles.wide, { opacity }]}>
          {children}
        </Animated.View>
      </GlassView>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  bar: { borderRadius: HEIGHT / 2, flexDirection: 'row', height: HEIGHT, paddingHorizontal: 6 },
  content: { alignItems: 'center', flexDirection: 'row' },
  place: { bottom: GAP, left: 0, position: 'absolute', right: 0 },
  wide: { flex: 1 },
})
