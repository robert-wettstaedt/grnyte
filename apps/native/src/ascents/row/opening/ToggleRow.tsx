import { useState, type ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { GROUP, groupRow, SEPARATOR } from '../../../ui/group'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'

interface Props {
  children: ReactNode
  expanded: boolean
  /** The first of its group: round corners above. */
  first: boolean
  /** The row's own color, by the page it stands on. */
  ground: string
  /** The ground of the row a link led to. It fades when this turns off. */
  highlight?: boolean
  /** Where the row's text starts, and with it the line below. */
  indent: number
  /** The whole row for a screen reader. What is drawn of it takes `UNSPOKEN`. */
  label: string
  /** The last of its group: round corners and no line below. */
  last: boolean
  /** Without it there is nothing to open, and the row only reads. */
  onToggle?: () => void
  testID?: string
}

const Ground = Animated.createAnimatedComponent(Pressable)

/** For what `label` says already, so that it is not read out a second time. */
export const UNSPOKEN = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const

/** The shell of a row that opens in place: its press, its place in a group and its motion. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories, checked on devices
export function ToggleRow({
  children,
  expanded,
  first,
  ground,
  highlight = false,
  indent,
  label,
  last,
  onToggle,
  testID,
}: Props) {
  const { border, selected } = useTheme()
  const motion = useLayoutMotion()
  const [pressed, setPressed] = useState(false)
  const hint = expanded ? m.common_showLess() : m.common_showMore()
  return (
    // Its height moves with the rows below, or it would cut its content off at once.
    <Animated.View layout={motion.spring} style={[groupRow(first, last), { backgroundColor: ground }]}>
      {highlight && (
        <Animated.View exiting={motion.fadeAway} style={[StyleSheet.absoluteFill, { backgroundColor: selected }]} />
      )}
      {/* Around everything, so a tap on a note or beside a photo counts too. Links and buttons inside keep their own. */}
      <Ground
        accessible={false}
        android_ripple={{ color: selected }}
        disabled={onToggle == null}
        focusable={false}
        // TalkBack would stop here first and read the note. What is inside stays reachable.
        importantForAccessibility="no"
        // Or a closing row would be shaded only as far as it will reach.
        layout={motion.spring}
        // Holding a note to copy from it is no tap: without this, letting go would close the row.
        onLongPress={() => undefined}
        onPress={onToggle}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[styles.content, pressed && Platform.OS === 'ios' && { backgroundColor: selected }]}
        testID={testID}
      >
        {/* The row as a screen reader and a keyboard know it. It lies behind, so no finger reaches it. */}
        {onToggle == null ? (
          <View accessibilityLabel={label} accessible style={StyleSheet.absoluteFill} />
        ) : (
          <Pressable
            accessibilityHint={Platform.OS === 'ios' && hint !== label ? hint : undefined}
            accessibilityLabel={label}
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onAccessibilityTap={onToggle}
            onPress={onToggle}
            style={StyleSheet.absoluteFill}
          />
        )}
        {children}
      </Ground>
      {/* Moves with the row's end, or it would cross the photos while the row closes. */}
      {SEPARATOR && !last && (
        <Animated.View
          layout={motion.spring}
          style={[SEPARATOR, { backgroundColor: border, left: GROUP.padding + indent }]}
        />
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  content: { gap: 8, paddingHorizontal: GROUP.padding, paddingVertical: 12 },
})
