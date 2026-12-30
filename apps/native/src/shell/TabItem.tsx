import type { ReactNode } from 'react'
import { Animated, Pressable, StyleSheet, Text, View, type PressableProps, type ViewStyle } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { useSpring } from '../ui/motion/useSpring'
import { useRipple } from '../ui/useRipple'

type Look = { color: string; filled: boolean }

type Props = Omit<PressableProps, 'android_ripple' | 'children' | 'onPressIn' | 'onPressOut' | 'style'> & {
  icon: (look: Look) => ReactNode
  /** Set by the tab trigger this is the child of. */
  isFocused?: boolean
  label: string
  shape: 'pill' | 'rail'
}

/** The width the indicator grows from, as Material's own does. */
const NARROW = 0.4

/** One tab of the Android bar. Pill: the indicator holds icon and label. Rail: it holds the icon, the label sits below. */
export function TabItem({ icon, isFocused = false, label, shape, ...pressable }: Props) {
  const theme = useTheme()
  const open = useSpring(isFocused ? 1 : 0)
  const { onLayout, press, ripple } = useRipple(`${theme.onSelected.slice(0, 7)}1a`)
  const look = LOOKS[shape]

  // The bar has a fixed height, so its labels grow only a little with the system text.
  const text = ({ color, filled }: Look) => (
    <Text
      maxFontSizeMultiplier={1.3}
      numberOfLines={1}
      style={{ color, fontSize: 11, fontWeight: filled ? '700' : '500' }}
    >
      {label}
    </Text>
  )
  // Both looks are always there. One appears before the other goes, or both would be pale halfway. The open one is wider
  // and gives the width, so nothing moves.
  const seen = open.interpolate({ extrapolate: 'clamp', inputRange: [0, 0.5], outputRange: [0, 1] })
  const left = open.interpolate({ extrapolate: 'clamp', inputRange: [0.5, 1], outputRange: [1, 0] })
  const both = (draw: (look: Look) => ReactNode) => (
    <View>
      <Animated.View style={[styles.face, { opacity: seen }]}>
        {draw({ color: theme.onSelected, filled: true })}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.face, { opacity: left }]}>
        {draw({ color: theme.muted, filled: false })}
      </Animated.View>
    </View>
  )
  const grown: Animated.WithAnimatedValue<ViewStyle> = {
    backgroundColor: theme.selected,
    opacity: open,
    transform: [{ scaleX: open.interpolate({ inputRange: [0, 1], outputRange: [NARROW, 1] }) }],
  }

  return (
    <Pressable
      {...pressable}
      {...press}
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={look.item}
    >
      {/* No touch target of its own, or the ripple would start at the wrong place. */}
      <View onLayout={onLayout} pointerEvents="none" style={look.indicator}>
        <Animated.View style={[StyleSheet.absoluteFill, look.corners, grown]} />
        <View {...ripple} style={StyleSheet.absoluteFill} />
        {both((face) => (
          <>
            {icon(face)}
            {shape === 'pill' && text(face)}
          </>
        ))}
      </View>
      {shape === 'rail' && <View pointerEvents="none">{both(text)}</View>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', gap: 2, justifyContent: 'center' },
  pillCorners: { borderRadius: 24 },
  pillIndicator: {
    alignItems: 'center',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    minWidth: 64,
    // Keeps the ripple inside the corners.
    overflow: 'hidden',
    paddingHorizontal: 14,
  },
  pillItem: { alignItems: 'center', flex: 1, height: '100%', justifyContent: 'center' },
  railCorners: { borderRadius: 16 },
  railIndicator: {
    alignItems: 'center',
    borderRadius: 16,
    height: 32,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 56,
  },
  railItem: { alignItems: 'center', gap: 4, minHeight: 56, width: 80 },
})

const LOOKS = {
  pill: { corners: styles.pillCorners, indicator: styles.pillIndicator, item: styles.pillItem },
  rail: { corners: styles.railCorners, indicator: styles.railIndicator, item: styles.railItem },
}
