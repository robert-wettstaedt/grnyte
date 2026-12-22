import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native'
import type { BarColors } from './barColors'

type Props = Omit<PressableProps, 'children' | 'style'> & {
  colors: BarColors
  icon: (color: string) => ReactNode
  /** Set by the tab trigger this is the child of. */
  isFocused?: boolean
  label: string
  shape: 'pill' | 'rail'
}

/** One tab of the Android bar. Pill: the indicator holds icon and label. Rail: it holds the icon, the label sits below. */
export function TabItem({ colors, icon, isFocused = false, label, shape, ...pressable }: Props) {
  const tone = isFocused
    ? { fill: colors.indicator, ink: colors.onIndicator, weight: '700' as const }
    : { fill: 'transparent', ink: colors.idle, weight: '500' as const }
  const look = LOOKS[shape]
  // The bar has a fixed height, so its labels grow only a little with the system text.
  const text = (
    <Text
      maxFontSizeMultiplier={1.3}
      numberOfLines={1}
      style={{ color: tone.ink, fontSize: 11, fontWeight: tone.weight }}
    >
      {label}
    </Text>
  )
  return (
    <Pressable
      {...pressable}
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={look.item}
    >
      <View style={StyleSheet.flatten([look.indicator, { backgroundColor: tone.fill }])}>
        {icon(tone.ink)}
        {shape === 'pill' && text}
      </View>
      {shape === 'rail' && text}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  pillIndicator: {
    alignItems: 'center',
    borderRadius: 24,
    gap: 2,
    height: 48,
    justifyContent: 'center',
    minWidth: 64,
    // Without it Android drops the corners when the fill changes.
    overflow: 'hidden',
    paddingHorizontal: 14,
  },
  pillItem: { alignItems: 'center', flex: 1, height: '100%', justifyContent: 'center' },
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
  pill: { indicator: styles.pillIndicator, item: styles.pillItem },
  rail: { indicator: styles.railIndicator, item: styles.railItem },
}
