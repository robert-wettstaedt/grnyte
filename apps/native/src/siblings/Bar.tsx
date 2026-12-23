import { GlassView } from 'expo-glass-effect'
import type { ReactNode } from 'react'
import { Animated, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSpring } from '../ui/motion/useSpring'
import { useGlass } from './useGlass'

const HEIGHT = 48
const GAP = 24

type Props = {
  /** Full width for the steps and the action together. One of them alone has a bar of its own size, on its side. */
  alignSelf: 'flex-end' | 'flex-start' | 'stretch'
  children: ReactNode
  shown: boolean
}

/** Glass at the bottom of the parent. It slides out and never fades: Liquid Glass breaks under an opacity. */
export function Bar({ alignSelf, children, shown }: Props) {
  const glass = useGlass()
  const { left, right } = useSafeAreaInsets()
  const translateY = useSpring(shown ? 0 : HEIGHT + GAP)
  const padding = { paddingLeft: Math.max(20, left), paddingRight: Math.max(20, right) }

  return (
    <Animated.View
      accessibilityElementsHidden={!shown}
      pointerEvents={shown ? 'box-none' : 'none'}
      style={[styles.place, padding, { transform: [{ translateY }] }]}
    >
      <GlassView {...glass} isInteractive style={[styles.bar, { alignSelf }]}>
        {children}
      </GlassView>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  bar: {
    alignItems: 'center',
    borderRadius: HEIGHT / 2,
    flexDirection: 'row',
    height: HEIGHT,
    paddingHorizontal: 6,
  },
  place: { bottom: GAP, left: 0, position: 'absolute', right: 0 },
})
